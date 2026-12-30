package studio.lingflow.mobile;

import android.media.*;
import android.net.Uri;
import java.nio.*;
import java.util.Arrays;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.json.JSONObject;
import com.k2fsa.sherpa.onnx.*;

/** Decode the selected document or direct HTTPS media link one segment at a time. */
final class VideoAhead {
    final MainActivity app;
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    final AtomicInteger epoch=new AtomicInteger();
    VideoAhead(MainActivity owner){app=owner;}
    void shutdown(){epoch.incrementAndGet();worker.shutdownNow();}
    boolean start(String id,int gen,double from,boolean separate){
        int ticket=epoch.incrementAndGet();
        if(id.isEmpty()||!CaptionService.installed(app))return false;
        boolean local=id.startsWith("local-");
        String uri=local?app.files.getString(id,null):id;
        if(uri==null)return false;
        Uri u=Uri.parse(uri);
        if(!local||!"content".equals(u.getScheme()))return false;
        worker.execute(()->decode(ticket,uri,gen,Math.max(0,from),separate?app.groups.profile(id):null));
        return true;
    }
    final class Segment {
        final int ticket,gen;
        final float[] data=new float[16000*7];
        final OfflineRecognizer model;
        VoiceGroups profile;
        double start;
        int size,quiet,voice;
        Segment(int t,int g,OfflineRecognizer m){ticket=t;gen=g;model=m;}
        void sample(float v,double time){
            if(size==0)start=time;
            data[size++]=v;
            if(Math.abs(v)>.012){quiet=0;voice++;}else quiet++;
            if(size==data.length||size>=24000&&quiet>=7100)flush();
        }
        void flush(){
            if(size==0||ticket!=epoch.get())return;
            String text="";int who=0;
            if(voice>=100){
                OfflineStream stream=model.createStream();
                try{
                    float[] pcm=Arrays.copyOf(data,size);
                    stream.acceptWaveform(pcm,16000);
                    model.decode(stream);text=model.getResult(stream).getText().trim();
                    if(profile!=null&&!text.isEmpty())who=profile.label(app,pcm,true,0);
                }finally{stream.release();}
            }
            if(ticket==epoch.get())app.js("videoSegment("+gen+","+start+","+(start+size/16000.0)+","+JSONObject.quote(text)+","+(profile==null?-1:who)+")");
            size=quiet=voice=0;
        }
    }
    void decode(int ticket,String uri,int gen,double from,VoiceGroups profile){
        if(ticket!=epoch.get())return;
        MediaExtractor ext=new MediaExtractor();
        MediaCodec codec=null;
        OfflineRecognizer model=null;
        boolean success=false;
        try{
            android.os.Process.setThreadPriority(android.os.Process.THREAD_PRIORITY_BACKGROUND);
            if(uri.startsWith("https://"))ext.setDataSource(uri,java.util.Collections.emptyMap());
            else ext.setDataSource(app,Uri.parse(uri),null);
            MediaFormat f=null;
            for(int i=0;i<ext.getTrackCount();i++){
                MediaFormat item=ext.getTrackFormat(i);
                if(item.getString(MediaFormat.KEY_MIME).startsWith("audio/")){
                    ext.selectTrack(i);f=item;break;
                }
            }
            if(f==null)return;
            if(from>0)ext.seekTo((long)(from*1e6),MediaExtractor.SEEK_TO_PREVIOUS_SYNC);
            codec=MediaCodec.createDecoderByType(f.getString(MediaFormat.KEY_MIME));
            codec.configure(f,null,null,0);codec.start();
            int rate=f.getInteger(MediaFormat.KEY_SAMPLE_RATE),channels=f.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
            model=CaptionService.createRecognizer(app);
            Segment seg=new Segment(ticket,gen,model);seg.profile=profile;
            MediaCodec.BufferInfo info=new MediaCodec.BufferInfo();
            boolean eof=false,floating=false;
            int phase=0,stalls=0;
            while(ticket==epoch.get()&&stalls++<1200){
                int in=eof?-1:codec.dequeueInputBuffer(3000);
                if(in>=0){
                    long pos=ext.getSampleTime();
                    // AAC priming frames may have a negative presentation timestamp.
                    int len=ext.readSampleData(codec.getInputBuffer(in),0);
                    eof=len<0;
                    codec.queueInputBuffer(in,0,Math.max(0,len),eof?0:pos,eof?MediaCodec.BUFFER_FLAG_END_OF_STREAM:0);
                    if(!eof)ext.advance();
                }
                int out=codec.dequeueOutputBuffer(info,5000);
                if(out==MediaCodec.INFO_OUTPUT_FORMAT_CHANGED){
                    f=codec.getOutputFormat();
                    rate=f.getInteger(MediaFormat.KEY_SAMPLE_RATE);channels=f.getInteger(MediaFormat.KEY_CHANNEL_COUNT);
                    floating=f.containsKey(MediaFormat.KEY_PCM_ENCODING)&&f.getInteger(MediaFormat.KEY_PCM_ENCODING)==AudioFormat.ENCODING_PCM_FLOAT;
                }
                if(out<0)continue;
                stalls=0;
                if(info.size>0){
                    ByteBuffer pcm=codec.getOutputBuffer(out).order(ByteOrder.nativeOrder());
                    int step=floating?4:2,stride=step*channels;
                    for(int i=0;i+stride<=info.size;i+=stride){
                        double time=info.presentationTimeUs/1e6+(double)(i/stride)/rate;
                        if(time<from)continue;
                        phase+=16000;
                        if(phase<rate)continue;
                        float sum=0;
                        for(int j=0;j<channels;j++){
                            int p=info.offset+i+j*step;
                            sum+=floating?pcm.getFloat(p):pcm.getShort(p)/32768f;
                        }
                        while(phase>=rate){seg.sample(sum/channels,time);phase-=rate;}
                    }
                }
                codec.releaseOutputBuffer(out,false);
                if((info.flags&MediaCodec.BUFFER_FLAG_END_OF_STREAM)!=0){seg.flush();success=true;break;}
            }
        }catch(Exception ignored){/* Let the user import an existing transcript instead. */}
        finally{
            if(codec!=null)codec.release();
            ext.release();
            if(model!=null)model.release();
            if(ticket==epoch.get())app.js("videoPrepared("+gen+","+success+")");
        }
    }
}
