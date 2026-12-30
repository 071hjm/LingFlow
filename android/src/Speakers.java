package studio.lingflow.mobile;

import android.media.*;
import android.net.Uri;
import java.nio.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.*;

/** Estimate speaker groups over a short window of local timed cues. No PCM leaves memory. */
final class Speakers {
    final MainActivity app;
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    final AtomicInteger generation=new AtomicInteger();
    final android.util.LruCache<String,VoiceGroups> profiles=new android.util.LruCache<>(12);
    synchronized VoiceGroups profile(String id){
        VoiceGroups result=profiles.get(id);
        if(result==null){result=new VoiceGroups();profiles.put(id,result);}
        return result;
    }
    Speakers(MainActivity owner){app=owner;}
    void cancel(){generation.incrementAndGet();}
    void shutdown(){cancel();worker.shutdownNow();}
    void label(String id,int start,String times){
        int token=generation.get();
        String path=app.files.getString(id,null);
        if(path==null)return;
        worker.execute(()->{
            if(token!=generation.get())return;
            MediaExtractor extractor=new MediaExtractor();
            MediaCodec codec=null;
            try{
                VoiceGroups voices=profile(id);
                JSONArray intervals=new JSONArray(times);
                extractor.setDataSource(app,Uri.parse(path),null);
                for(int t=0;t<extractor.getTrackCount();t++){
                    MediaFormat format=extractor.getTrackFormat(t);
                    String mime=format.getString(MediaFormat.KEY_MIME);
                    if(mime==null||!mime.startsWith("audio/"))continue;
                    extractor.selectTrack(t);
                    codec=MediaCodec.createDecoderByType(mime);
                    codec.configure(format,null,null,0);codec.start();
                    int rate=format.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                    int channels=format.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
                    MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();
                    for(int j=0;j<Math.min(34,intervals.length())&&generation.get()==token;j++){
                        JSONArray pair=intervals.getJSONArray(j);
                        int seed=pair.optInt(2);
                        if(seed>0&&voices.known(seed))continue;
                        long a=(long)(pair.getDouble(0)*1000000),b=(long)(pair.getDouble(1)*1000000);
                        if(b-a<300000)continue;
                        extractor.seekTo(a,MediaExtractor.SEEK_TO_PREVIOUS_SYNC);codec.flush();
                        float[] samples=new float[96000];
                        int count=0,phase=0;boolean eof=false;
                        for(int tries=0;tries<700&&generation.get()==token&&count<samples.length;tries++){
                            int in=eof?-1:codec.dequeueInputBuffer(2000);
                            if(in>=0){
                                long pos=extractor.getSampleTime();
                                int length=pos>=b?-1:extractor.readSampleData(codec.getInputBuffer(in),0);
                                eof=length<0;
                                codec.queueInputBuffer(in,0,Math.max(length,0),Math.max(pos,0),eof?MediaCodec.BUFFER_FLAG_END_OF_STREAM:0);
                                if(!eof)extractor.advance();
                            }
                            int index=codec.dequeueOutputBuffer(info,3000);
                            if(index==MediaCodec.INFO_OUTPUT_FORMAT_CHANGED){
                                MediaFormat output=codec.getOutputFormat();
                                rate=output.getInteger(MediaFormat.KEY_SAMPLE_RATE);
                                channels=output.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
                            }
                            if(index<0)continue;
                            if(info.size>0){
                                ByteBuffer bytes=codec.getOutputBuffer(index).order(ByteOrder.nativeOrder());
                                int stride=2*channels;
                                for(int k=0;k+stride<=info.size&&count<samples.length;k+=stride){
                                    long at=info.presentationTimeUs+(k/stride)*1000000L/rate;
                                    if(at<a||at>=b)continue;
                                    phase+=16000;
                                    if(phase<rate)continue;
                                    float sum=0;
                                    for(int ch=0;ch<channels;ch++)sum+=bytes.getShort(info.offset+k+ch*2)/32768f;
                                    while(phase>=rate&&count<samples.length){samples[count++]=sum/channels;phase-=rate;}
                                }
                            }
                            codec.releaseOutputBuffer(index,false);
                            if((info.flags&MediaCodec.BUFFER_FLAG_END_OF_STREAM)!=0)break;
                        }
                        if(generation.get()!=token)return;
                        int who=voices.label(app,Arrays.copyOf(samples,count),true,seed);
                        if(seed==0&&generation.get()==token)app.js("tagVoice("+JSONObject.quote(id)+","+pair.optInt(3,start+j)+","+who+","+pair.getDouble(0)+")");
                    }
                    break;
                }
            }catch(Exception ignored){/* Unsupported tracks keep unlabelled captions. */}
            finally{if(codec!=null)codec.release();extractor.release();}
        });
    }
}
