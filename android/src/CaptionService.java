package studio.lingflow.mobile;

import android.app.*;
import android.content.*;
import android.content.pm.ServiceInfo;
import android.graphics.*;
import android.graphics.drawable.GradientDrawable;
import android.media.*;
import android.media.projection.*;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.widget.*;
import java.io.File;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.*;
import com.k2fsa.sherpa.onnx.*;

/** Only audio allowed by Android playback capture is read. No mic or video stream. */
public final class CaptionService extends Service {
    static final String STOP="studio.lingflow.mobile.STOP_CAPTIONS";
    static volatile boolean active=false;
    interface Sink{boolean onlyLabels();VoiceGroups voices();void receive(String text,String label,double seconds,boolean complete);}
    static volatile Sink sink;
    private static CaptionService running;
    private static final Set<Activity> visible=Collections.newSetFromMap(new WeakHashMap<>());
    boolean external;
    volatile int route; // 0 idle, 1 app, 2 other apps
    volatile int epoch;
    static void visible(Activity a,boolean on){
        if(on)visible.add(a);else visible.remove(a);
        if(running!=null)running.route();
    }
    static void target(Sink target){
        if(sink==target)return;
        sink=target;
        if(running!=null)running.route();
    }
    static boolean auto(){return running!=null&&running.external;}
    void route(){
        epoch++;
        route=!visible.isEmpty()?(sink==null?0:1):external?2:0;
        latest.set(null);ticket++;wordTicket++;
        if(overlay!=null){overlay.setVisibility(View.GONE);definition.setVisibility(View.GONE);}
    }
    static final class Block{
        final float[] pcm;
        final boolean complete;
        final int epoch;
        final long time=SystemClock.elapsedRealtime();
        Block(float[] x,boolean done,int generation){pcm=x;complete=done;epoch=generation;}
    }
    final Handler main=new Handler(Looper.getMainLooper());
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    final ExecutorService decoder=Executors.newSingleThreadExecutor();
    final AtomicBoolean decoding=new AtomicBoolean();
    final AtomicReference<Block> latest=new AtomicReference<>();
    final LocalTranslate translator=new LocalTranslate();
    final ArrayList<Double> pitches=new ArrayList<>();
    final int rate=16000;
    volatile boolean closing;
    MediaProjection projection;
    AudioRecord recorder;
    WindowManager wm;
    LinearLayout overlay;
    TextView original,translated,definition;
    long wordTicket,lastShown;
    int delay=2;
    boolean bilingual,group;
    long ticket;
    OfflineRecognizer recognizer;
    @Override public IBinder onBind(Intent i){return null;}
    int dp(int x){return Math.round(x*getResources().getDisplayMetrics().density);}
    static boolean installed(Context c){
        try(java.io.InputStream m=c.getAssets().open("asr/tiny-encoder.int8.onnx");
            java.io.InputStream t=c.getAssets().open("asr/tiny-tokens.txt")){return m.available()>0&&t.available()>0;}
        catch(java.io.IOException e){return false;}
    }
    @Override public int onStartCommand(Intent intent,int flags,int startId){
        if(intent==null||STOP.equals(intent.getAction())){stopSelf();return START_NOT_STICKY;}
        if(active)return START_NOT_STICKY;
        active=true;running=this;external=!intent.getBooleanExtra("internal",false);
        delay=intent.getIntExtra("hold",2);bilingual=intent.getBooleanExtra("bilingual",false);group=intent.getBooleanExtra("speakers",true);
        try{
            NotificationManager manager=getSystemService(NotificationManager.class);
            manager.createNotificationChannel(new NotificationChannel("captions","跨应用字幕",NotificationManager.IMPORTANCE_LOW));
            PendingIntent stop=PendingIntent.getService(this,70,new Intent(this,CaptionService.class).setAction(STOP),PendingIntent.FLAG_IMMUTABLE);
            Notification note=new Notification.Builder(this,"captions").setSmallIcon(R.mipmap.icon).setOngoing(true)
                .setContentTitle("VocaSail 实时字幕").setContentText("正在识别允许捕获的播放音频，点击停止").setContentIntent(stop)
                .addAction(new Notification.Action.Builder(android.R.drawable.ic_delete,"停止",stop).build()).build();
            startForeground(552,note,ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION);
            Intent grant=intent.getParcelableExtra("consent");
            projection=getSystemService(MediaProjectionManager.class).getMediaProjection(Activity.RESULT_OK,grant);
            if(projection==null||!installed(this)||(external&&!Settings.canDrawOverlays(this)))throw new IllegalStateException();
            projection.registerCallback(new MediaProjection.Callback(){@Override public void onStop(){stopSelf();}},main);
            if(external)showOverlay();
            route();
            worker.execute(this::capture);
        }catch(Exception e){failure("启动失败，请检查音频、悬浮窗和共享授权");}
        return START_NOT_STICKY;
    }
    void failure(String msg){main.post(()->{if(!closing){Toast.makeText(this,msg,Toast.LENGTH_LONG).show();stopSelf();}});}
    void showOverlay(){
        wm=getSystemService(WindowManager.class);
        int w=Math.min(dp(680),getResources().getDisplayMetrics().widthPixels-dp(20));
        WindowManager.LayoutParams lp=new WindowManager.LayoutParams(w,-2,WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY,WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE,PixelFormat.TRANSLUCENT);
        lp.gravity=Gravity.BOTTOM|Gravity.CENTER_HORIZONTAL;lp.y=dp(75);
        overlay=new LinearLayout(this);overlay.setGravity(Gravity.CENTER_VERTICAL);overlay.setPadding(dp(9),dp(6),dp(4),dp(6));
        GradientDrawable bg=new GradientDrawable();bg.setColor(0xe813263b);bg.setCornerRadius(dp(18));overlay.setBackground(bg);
        LinearLayout text=new LinearLayout(this);text.setOrientation(LinearLayout.VERTICAL);
        overlay.addView(text,new LinearLayout.LayoutParams(0,-2,1));
        original=new TextView(this);original.setTextColor(Color.WHITE);original.setGravity(Gravity.CENTER);original.setTextSize(17);original.setText("正在准备本机字幕…");text.addView(original);
        translated=new TextView(this);translated.setTextColor(0xff8effe4);translated.setTextSize(16);translated.setGravity(Gravity.CENTER);text.addView(translated);
        definition=new TextView(this);definition.setTextColor(0xffffcf80);definition.setTextSize(15);definition.setGravity(Gravity.CENTER);definition.setVisibility(View.GONE);definition.setMaxLines(4);text.addView(definition);
        Button stop=new Button(this,null,android.R.attr.borderlessButtonStyle);stop.setText("×");stop.setTextColor(Color.WHITE);stop.setTextSize(24);stop.setPadding(0,0,0,0);stop.setContentDescription("停止实时字幕");stop.setOnClickListener(v->stopSelf());overlay.addView(stop,dp(42),dp(42));
        overlay.setOnTouchListener(new View.OnTouchListener(){
            float x,y;int initialX,initialY;
            public boolean onTouch(View v,MotionEvent e){
                if(e.getAction()==MotionEvent.ACTION_DOWN){x=e.getRawX();y=e.getRawY();initialX=lp.x;initialY=lp.y;}
                if(e.getAction()==MotionEvent.ACTION_UP&&Math.abs(x-e.getRawX())<dp(8)&&Math.abs(y-e.getRawY())<dp(8)){
                    int[] origin=new int[2];
                    for(TextView line:new TextView[]{original,translated}){
                        line.getLocationOnScreen(origin);
                        String word=WordLookup.hit(line,x-origin[0],y-origin[1]);
                        if(word!=null){lookup(word);break;}
                    }
                }
                if(e.getAction()==MotionEvent.ACTION_MOVE){lp.x=initialX+Math.round(e.getRawX()-x);lp.y=Math.max(0,initialY-Math.round(e.getRawY()-y));wm.updateViewLayout(overlay,lp);}
                return true;
            }
        });
        wm.addView(overlay,lp);
    }
    void lookup(String word){
        long w=++wordTicket;
        definition.setVisibility(View.VISIBLE);definition.setText(word);
        LocalTranslate.pool.execute(()->{
            org.json.JSONArray data=WordLookup.lookup(getApplicationContext(),word.toLowerCase(Locale.ROOT).replace('’','\''));
            String ipa=data.optString(1);
            String meaning=data.optString(0);
            main.post(()->{
                if(!closing&&w==wordTicket)definition.setText(word+(ipa.isEmpty()?"":"  /"+ipa+"/")+"  "+(meaning.isEmpty()?"未收录":meaning));
            });
        });
        main.postDelayed(()->{
            if(closing||w!=wordTicket)return;
            definition.setVisibility(View.GONE);
            if(delay>=0&&SystemClock.uptimeMillis()-lastShown>=Math.max(350,delay*1000))overlay.setVisibility(View.GONE);
        },4500);
    }
    static OfflineRecognizer createRecognizer(Context context){
            String path="asr/";
            OfflineWhisperModelConfig whisper=new OfflineWhisperModelConfig();
            whisper.setEncoder(path+"tiny-encoder.int8.onnx");
            whisper.setDecoder(path+"tiny-decoder.int8.onnx");
            whisper.setLanguage("en");
            whisper.setTask("transcribe");
            OfflineModelConfig m=new OfflineModelConfig();
            m.setWhisper(whisper);m.setTokens(path+"tiny-tokens.txt");m.setNumThreads(2);
            OfflineRecognizerConfig cfg=new OfflineRecognizerConfig();cfg.setModelConfig(m);
            FeatureConfig features=new FeatureConfig();features.setSampleRate(16000);features.setFeatureDim(80);cfg.setFeatConfig(features);
            return new OfflineRecognizer(context.getAssets(),cfg);
    }
    void capture(){
        try{
            recognizer=createRecognizer(this);
            if(closing)return;
            int generation=-1;
            while(!closing){
            generation=epoch;
            int mode=route;
            if(mode==0){Thread.sleep(140);continue;}
            AudioPlaybackCaptureConfiguration.Builder builder=new AudioPlaybackCaptureConfiguration.Builder(projection)
                .addMatchingUsage(AudioAttributes.USAGE_MEDIA).addMatchingUsage(AudioAttributes.USAGE_GAME)
                .addMatchingUsage(AudioAttributes.USAGE_UNKNOWN);
            if(mode==1)builder.addMatchingUid(android.os.Process.myUid());else builder.excludeUid(android.os.Process.myUid());
            AudioPlaybackCaptureConfiguration cap=builder.build();
            AudioFormat format=new AudioFormat.Builder().setChannelMask(AudioFormat.CHANNEL_IN_MONO).setSampleRate(rate).setEncoding(AudioFormat.ENCODING_PCM_16BIT).build();
            recorder=new AudioRecord.Builder().setAudioPlaybackCaptureConfig(cap).setAudioFormat(format)
                .setBufferSizeInBytes(Math.max(rate*2,AudioRecord.getMinBufferSize(rate,AudioFormat.CHANNEL_IN_MONO,AudioFormat.ENCODING_PCM_16BIT)*3)).build();
            recorder.startRecording();
            if(recorder.getRecordingState()!=AudioRecord.RECORDSTATE_RECORDING)throw new IllegalStateException();
            short[] block=new short[rate/10];
            float[] window=new float[rate*6];
            int pos=0,silence=0,last=0;
            while(!closing&&generation==epoch){
                int n=recorder.read(block,0,block.length);
                if(n<=0)throw new IllegalStateException();
                double e=0;
                for(int j=0;j<n;j++)e+=(double)block[j]*block[j];
                boolean loud=e/n>3600;
                if(!loud&&pos==0)continue;
                silence=loud?0:silence+1;
                for(int j=0;j<n&&pos<window.length;j++)window[pos++]=block[j]/32768f;
                boolean done=silence>=4||pos>=window.length;
                if(pos>=rate/2&&(done||pos-last>=rate*13/10)){
                    latest.set(new Block(Arrays.copyOf(window,pos),done,generation));last=pos;
                    schedule();
                }
                if(done){pos=0;last=0;silence=0;}
            }
            recorder.stop();recorder.release();recorder=null;
            }
        }catch(Exception|LinkageError e){failure("当前设备未能启动播放音频识别");}
        finally{
            if(recorder!=null){try{recorder.stop();}catch(Exception ignored){}recorder.release();}
            decoder.execute(()->{if(recognizer!=null)recognizer.release();});
            decoder.shutdown();
        }
    }
    void schedule(){
        if(closing||!decoding.compareAndSet(false,true))return;
        decoder.execute(()->{
            try{
                Block b;
                while(!closing&&(b=latest.getAndSet(null))!=null){
                    final Block chunk=b;
                    float[] pcm=chunk.pcm;
                    Sink subscriber=sink;
                    if(route==1&&subscriber!=null&&subscriber.onlyLabels()){
                        if(chunk.complete&&chunk.epoch==epoch){
                            int who=subscriber.voices().label(this,pcm,true,0);
                            if(who>0)main.post(()->{
                                if(!closing&&chunk.epoch==epoch&&sink==subscriber&&subscriber.onlyLabels())
                                    subscriber.receive("",String.valueOf((char)(64+who)),pcm.length/16000.0,true);
                            });
                        }
                        continue;
                    }
                    OfflineStream s=recognizer.createStream();
                    try{
                        s.acceptWaveform(pcm,rate);recognizer.decode(s);
                        OfflineRecognizerResult r=recognizer.getResult(s);
                        String text=r.getText().trim(),lang="en";
                        if(text.isEmpty())continue;
                        Sink target=sink;
                        VoiceGroups profile=route==1&&target!=null?target.voices():externalVoices;
                        int id=group&&chunk.complete&&epoch==chunk.epoch?profile.label(this,pcm,true,0):0;
                        String label=id==0?"":String.valueOf((char)(64+id));
                        main.post(()->{
                            if(closing||epoch!=chunk.epoch)return;
                            if(route==2)display(text,lang,label);
                            else if(!closing&&sink!=null)sink.receive(text,label,pcm.length/(double)rate+(SystemClock.elapsedRealtime()-chunk.time)/1000.0,chunk.complete);
                        });
                    }finally{s.release();}
                }
            }catch(Exception e){failure("字幕识别中断，请重新开启");}
            finally{decoding.set(false);if(latest.get()!=null&&!closing)schedule();}
        });
    }
    final VoiceGroups externalVoices=new VoiceGroups();
    void display(String text,String lang,String label){
        if(closing)return;
        lastShown=SystemClock.uptimeMillis();long id=++ticket;
        overlay.setVisibility(View.VISIBLE);
        original.setText(android.text.TextUtils.concat(label.isEmpty()?"":label+"  ",WordColors.paint(this,text)));translated.setText("");
        if(delay>=0)main.postDelayed(()->{if(id==ticket&&!closing&&definition.getVisibility()!=View.VISIBLE)overlay.setVisibility(View.GONE);},Math.max(350,delay*1000));
        if(!bilingual)return;
        String source=Arrays.asList("zh","en","ja","ko").contains(lang)?lang:LocalTranslate.identify(text);
        translator.subtitle(getApplicationContext(),text,source,"zh".equals(source)?"en":"zh",(value,ok)->{
            if(!closing&&id==ticket)translated.setText(ok?WordColors.paint(this,value):value.startsWith("正在")?"":value);
        });
    }
    @Override public void onDestroy(){
        closing=true;active=false;running=null;sink=null;main.removeCallbacksAndMessages(null);translator.close();
        if(projection!=null)projection.stop();
        if(overlay!=null&&overlay.isAttachedToWindow())wm.removeView(overlay);
        worker.shutdown();stopForeground(true);super.onDestroy();
    }
}
