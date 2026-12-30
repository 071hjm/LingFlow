package studio.lingflow.mobile;

import android.content.Context;
import ai.onnxruntime.*;
import java.nio.*;
import java.util.*;
import java.util.concurrent.*;
import java.io.*;
import org.json.JSONArray;

/** Offline English to simplified Chinese. All inference runs on a single worker. */
final class Opus {
    static final ExecutorService queue=Executors.newSingleThreadExecutor();
    private static Opus instance;
    private static final class Piece{
        final int id; final double score;
        Piece(int i,double s){id=i;score=s;}
    }
    private final HashMap<String,Piece> pieces=new HashMap<>();
    private int longest;
    private final JSONArray vocabulary;
    private final OrtEnvironment env=OrtEnvironment.getEnvironment();
    private final OrtSession encoder,decoder;
    static String translate(Context c,String input)throws Exception{
        if(instance==null)instance=new Opus(c);
        return instance.run(input);
    }
    private Opus(Context c)throws Exception{
        JSONArray tokens=new JSONArray(MainActivity.read(c.getAssets().open("opus-sp.json"),4000000));
        for(int i=3;i<tokens.length();i++){
            JSONArray t=tokens.getJSONArray(i);String s=t.getString(0);
            pieces.put(s,new Piece(i,t.getDouble(1)));longest=Math.max(longest,s.length());
        }
        vocabulary=new JSONArray(MainActivity.read(c.getAssets().open("opus-vocab.json"),4000000));
        try(OrtSession.SessionOptions opts=new OrtSession.SessionOptions()){
            opts.setIntraOpNumThreads(2);opts.setInterOpNumThreads(1);
            opts.setMemoryPatternOptimization(false);opts.setCPUArenaAllocator(false);
            encoder=env.createSession(model(c,"opus-enc.onnx"),opts);
            decoder=env.createSession(model(c,"opus-dec.onnx"),opts);
        }
    }
    private byte[] model(Context c,String asset)throws Exception{
        try(InputStream in=c.getAssets().open(asset);DataInputStream data=new DataInputStream(in)){
            byte[] bytes=new byte[in.available()];data.readFully(bytes);return bytes;
        }
    }
    private long[] encode(String text){
        String s="▁"+java.text.Normalizer.normalize(text,java.text.Normalizer.Form.NFKC).trim().replace('’','\'').replaceAll("\\s+","▁");
        int n=s.length();
        double[] scores=new double[n+1];Arrays.fill(scores,-1e10);scores[0]=0;
        int[] prev=new int[n+1],ids=new int[n+1];
        for(int i=0;i<n;i++){
            for(int j=i+1;j<=n&&j<=i+longest;j++){
                Piece p=pieces.get(s.substring(i,j));
                if(p==null&&j>i+1)continue;
                double r=scores[i]+(p==null?-100:p.score);
                if(r>scores[j]){scores[j]=r;prev[j]=i;ids[j]=p==null?0:p.id;}
            }
        }
        ArrayList<Integer> rev=new ArrayList<>();
        for(int i=n;i>0;i=prev[i])rev.add(ids[i]);
        if(rev.size()>246)throw new IllegalArgumentException("long sentence");
        long[] x=new long[rev.size()+2];x[0]=32000;x[x.length-1]=32001;
        for(int i=0;i<rev.size();i++)x[i+1]=rev.get(rev.size()-i-1);
        return x;
    }
    private OnnxTensor ints(long... x)throws OrtException{return OnnxTensor.createTensor(env,LongBuffer.wrap(x),new long[]{x.length});}
    private String run(String input)throws Exception{
        long[] x=encode(input),pos=new long[x.length];
        for(int i=0;i<x.length;i++)pos[i]=i;
        Map<String,OnnxTensor> args=new HashMap<>();
        StringBuilder result=new StringBuilder();
        try(OnnxTensor ids=ints(x);OnnxTensor positions=ints(pos);OnnxTensor zero=OnnxTensor.createTensor(env,FloatBuffer.allocate(0),new long[]{12,8,0,64})){
            args.put("ids",ids);args.put("positions",positions);
            try(OrtSession.Result memory=encoder.run(args)){
                args.clear();args.put("memory",(OnnxTensor)memory.get(0));
                OrtSession.Result previous=null;long id=0;
                try{
                    HashSet<String> seen=new HashSet<>();
                    ArrayList<Long> history=new ArrayList<>();
                    for(int step=0;step<Math.min(150,x.length*3+12);step++){
                        try(OnnxTensor token=ints(id);OnnxTensor at=ints(step);OnnxTensor factor=OnnxTensor.createTensor(env,new float[]{step==0?0:22.627417f})){
                            args.put("id",token);args.put("step",at);args.put("factor",factor);
                            args.put("cache",previous==null?zero:(OnnxTensor)previous.get(1));
                            OrtSession.Result next=decoder.run(args);
                            if(previous!=null)previous.close();
                            previous=next;
                            long[] options=((long[][])next.get(0).getValue())[0];id=0;
                            String prefix=step<3?"":history.subList(step-3,step).toString();
                            for(long option:options){
                                if(option==0)break;
                                if(option==1||option==5||step>=3&&!seen.add(prefix+option))continue;
                                id=option;break;
                            }
                            if(id==0)break;
                            history.add(id);result.append(vocabulary.getString((int)id));
                        }
                    }
                }finally{if(previous!=null)previous.close();}
            }
        }
        String out=result.toString().replace('▁',' ').trim().replaceAll("(?<=[一-鿿]) +(?=[一-鿿。！？])","").replaceAll("([。！？])(?:\\s*\\1)+","$1").replace("?","？").replace("!","！").replaceAll("(?<=[一-鿿]),", "，");
        if(!out.matches("(?s).*[一-鿿].*"))throw new IOException("no translation");
        return out;
    }
}
