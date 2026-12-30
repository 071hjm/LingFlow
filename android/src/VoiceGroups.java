package studio.lingflow.mobile;

import android.content.Context;
import com.k2fsa.sherpa.onnx.*;
import java.util.*;

/** A single reusable CPU model and separate transient centroids per video. */
final class VoiceGroups {
    private static SpeakerEmbeddingExtractor model;
    private final float[][] centers=new float[27][];
    private static boolean normalize(float[] v){
        double norm=0;
        for(float x:v)norm+=x*x;
        if(!Double.isFinite(norm)||norm<1e-12)return false;
        float scale=(float)(1/Math.sqrt(norm));
        for(int i=0;i<v.length;i++)v[i]*=scale;
        return true;
    }
    private static synchronized float[] embed(Context app,float[] pcm){
        if(model==null){
            SpeakerEmbeddingExtractorConfig cfg=new SpeakerEmbeddingExtractorConfig("speaker/campplus.onnx",2,false,"cpu");
            model=new SpeakerEmbeddingExtractor(app.getAssets(),cfg);
        }
        OnlineStream stream=model.createStream();
        try{
            stream.acceptWaveform(pcm,16000);stream.inputFinished();
            if(!model.isReady(stream))return null;
            float[] v=model.compute(stream);
            return v!=null&&normalize(v)?v:null;
        }finally{stream.release();}
    }
    synchronized boolean known(int id){return id>0&&id<centers.length&&centers[id]!=null;}
    int label(Context app,float[] raw,boolean complete,int seed){
        int frames=Math.min(300,raw.length/320);
        float[] energy=new float[frames];
        float threshold=1e-6f;
        for(int i=0;i<frames;i++){
            float sum=0;
            for(int j=i*320;j<i*320+320;j++)sum+=raw[j]*raw[j];
            energy[i]=sum/320;
            threshold=Math.max(threshold,energy[i]*.001f);
        }
        int left=frames,right=0,active=0;
        for(int i=0;i<frames;i++)if(energy[i]>threshold){
            left=Math.min(left,i);right=i;active++;
        }
        if(active<14||frames<20)return 0;
        float[] samples=Arrays.copyOfRange(raw,Math.max(0,left-2)*320,Math.min(raw.length,(right+3)*320));
        try{
            float[] v=embed(app,samples);
            return v==null?0:assign(v,samples.length,complete,seed);
        }catch(RuntimeException|LinkageError e){
            android.util.Log.w("VocaSailSpeaker",e.getClass().getSimpleName());return 0;
        }
    }
    private synchronized int assign(float[] v,int length,boolean complete,int seed){
        if(seed>0&&seed<centers.length){
            if(!known(seed))centers[seed]=v;
            return seed;
        }
        int match=0,free=0;
        float best=-1,second=-1;
        for(int i=1;i<centers.length;i++){
            float[] c=centers[i];
            if(c==null){if(free==0)free=i;continue;}
            float score=0;
            for(int j=0;j<v.length;j++)score+=v[j]*c[j];
            if(score>best){second=best;best=score;match=i;}
            else second=Math.max(second,score);
        }
        if(best<.31f){
            if(!complete||length<14400||best>=.21f&&length<20800||free==0)return 0;
            centers[free]=v;
            return free;
        }
        if(best-second<.045f&&best<.55f)return 0;
        if(complete&&length>=19200&&best>=.42f){
            float[] c=centers[match];
            for(int j=0;j<v.length;j++)c[j]=.78f*c[j]+.22f*v[j];
            normalize(c);
        }
        return match;
    }
}
