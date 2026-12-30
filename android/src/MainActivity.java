package studio.lingflow.mobile;

import android.app.*;
import android.content.*;
import android.content.res.AssetFileDescriptor;
import android.database.Cursor;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.OpenableColumns;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import org.json.*;
import java.io.*;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;
import java.util.*;
import java.util.concurrent.*;
import java.util.regex.*;

public final class MainActivity extends Activity {
    static final String BASE="https://appassets.androidplatform.net/";
    static final int VIDEO=20, SUB=21, VOICE=22;
    WebView page;
    Speakers groups;
    final VideoAhead ahead=new VideoAhead(this);
    FrameLayout frame;
    VideoOverlay subtitles;
    boolean landscape(){return getResources().getConfiguration().orientation==android.content.res.Configuration.ORIENTATION_LANDSCAPE;}
    @Override public void onConfigurationChanged(android.content.res.Configuration cfg){
        super.onConfigurationChanged(cfg);
        js("window.rotateVideo&&rotateVideo("+landscape()+")");
    }
    SharedPreferences files;
    TextToSpeech tts;
    final LocalTranslate local=new LocalTranslate(),cueTranslator=new LocalTranslate();
    int hold=2;
    boolean bilingual,tag;
    boolean loaded;
    void selection(Intent intent){
        String text=intent.getStringExtra("selection");
        if(text!=null&&loaded){intent.removeExtra("selection");js("receiveSelection("+JSONObject.quote(text)+")");}
    }
    @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);selection(i);}
    void captions(){
        if(Build.VERSION.SDK_INT<29){notice("跨应用字幕需要 Android 10 及以上");return;}
        if(!CaptionService.installed(this)){notice("内置字幕资源不可用，请重新安装完整应用");return;}
        if(!android.provider.Settings.canDrawOverlays(this)){
            try{startActivityForResult(new Intent(android.provider.Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName())),80);}
            catch(Exception e){notice("请在系统设置中允许 VocaSail 显示悬浮窗");}
            return;
        }
        if(checkSelfPermission(android.Manifest.permission.RECORD_AUDIO)!=0){
            String[] permissions=Build.VERSION.SDK_INT>=33?new String[]{android.Manifest.permission.RECORD_AUDIO,android.Manifest.permission.POST_NOTIFICATIONS}:new String[]{android.Manifest.permission.RECORD_AUDIO};
            requestPermissions(permissions,81);return;
        }
        try{startActivityForResult(getSystemService(android.media.projection.MediaProjectionManager.class).createScreenCaptureIntent(),82);}
        catch(Exception e){notice("设备未提供系统共享授权");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] names,int[] results){
        super.onRequestPermissionsResult(code,names,results);
        if(code==81){if(results.length>0&&results[0]==0)captions();else notice("未授权音频捕获，字幕未启动");}
    }
    boolean speechReady, speechFailed, immersive;
    String queued, queuedLang;
    final ExecutorService worker=Executors.newSingleThreadExecutor();
    WebChromeClient.CustomViewCallback custom;
    View fullscreen;

    @Override protected void onCreate(Bundle saved){
        super.onCreate(saved);
        files=getSharedPreferences("media",MODE_PRIVATE);
        frame=new FrameLayout(this);
        frame.setBackgroundColor(Color.rgb(7,22,40));
        setContentView(frame);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            frame.setOnApplyWindowInsetsListener((v,i)->{
                android.graphics.Insets b=i.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(b.left,b.top,b.right,b.bottom);
                return WindowInsets.CONSUMED;
            });
            frame.requestApplyInsets();
        }
        groups=new Speakers(this);
        page=new WebView(this);
        page.setBackgroundColor(Color.rgb(7,22,40));
        frame.addView(page,-1,-1);
        subtitles=new VideoOverlay(this,frame,word->js("openCaptionWord("+JSONObject.quote(word)+")"),null);
        WebSettings s=page.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        page.addJavascriptInterface(new Device(),"Device");
        page.setWebViewClient(new WebViewClient(){
            @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){return true;}
            @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){
                try {return resource(r);}catch(Exception ignored){return missing();}
            }
            @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail detail){
                frame.removeView(v); v.destroy();page=null;recreate();return true;
            }
        });
        page.setWebChromeClient(new WebChromeClient(){
            @Override public void onShowCustomView(View v,CustomViewCallback c){
                if(fullscreen!=null){c.onCustomViewHidden();return;}
                fullscreen=v;custom=c;frame.addView(v,-1,-1);bars(true);
            }
            @Override public void onHideCustomView(){leaveFull();}
        });
        page.loadUrl(BASE+"index.html");
        tts=new TextToSpeech(getApplicationContext(),status->{
            speechReady=status==TextToSpeech.SUCCESS;
            speechFailed=!speechReady;
            if(queued!=null&&speechReady)say(queued,queuedLang);
            else if(queued!=null)missingVoice(queuedLang,queued);
            queued=null;
        });
    }
    void leaveFull(){
        if(fullscreen==null)return;
        frame.removeView(fullscreen);fullscreen=null;custom.onCustomViewHidden();bars(immersive);
    }
    void bars(boolean hide){
        if(Build.VERSION.SDK_INT>=30){
            WindowInsetsController c=getWindow().getInsetsController();
            if(c==null)return;
            c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            if(hide)c.hide(WindowInsets.Type.systemBars());else c.show(WindowInsets.Type.systemBars());
        }else getWindow().getDecorView().setSystemUiVisibility(hide?View.SYSTEM_UI_FLAG_FULLSCREEN|View.SYSTEM_UI_FLAG_HIDE_NAVIGATION|View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY:0);
    }
    WebResourceResponse missing(){return new WebResourceResponse("text/plain","UTF-8",404,"Not found",null,new ByteArrayInputStream(new byte[0]));}
    WebResourceResponse resource(WebResourceRequest request)throws IOException{
        String url=request.getUrl().toString();
        if(!url.startsWith(BASE)){
            return missing();
        }
        String name=url.substring(BASE.length());
        if(!name.matches("[A-Za-z0-9_-]+[.][a-z0-9]+"))return missing();
        String ext=name.substring(name.lastIndexOf('.')+1);
        if(ext.equals("mp4")){
            AssetFileDescriptor f;
            if(name.startsWith("local-")){
                String uri=files.getString(name,null);
                if(uri==null)return missing();
                f=getContentResolver().openAssetFileDescriptor(Uri.parse(uri),"r");
            }else f=getAssets().openFd(name);
            if(f==null)return missing();
            // WebView applies the request's byte range to the full stream itself.
            // Supplying a sliced response as well causes a second seek on resume.
            try{
                long size=f.getLength();
                Map<String,String> headers=new HashMap<>();
                headers.put("Cache-Control","no-store");
                String range="";
                for(Map.Entry<String,String> e:request.getRequestHeaders().entrySet())
                    if(e.getKey().equalsIgnoreCase("Range"))range=e.getValue();
                Matcher m=Pattern.compile("bytes=(\\d+)-(\\d*)").matcher(range);
                boolean partial=size>0&&m.matches();
                if(size>0){
                    headers.put("Accept-Ranges","bytes");
                }
                if(partial){
                    long start=Long.parseLong(m.group(1));
                    long last=m.group(2).isEmpty()?size-1:Math.min(size-1,Long.parseLong(m.group(2)));
                    if(start>last){f.close();return missing();}
                    headers.put("Content-Range","bytes "+start+"-"+last+"/"+size);
                }
                return new WebResourceResponse("video/mp4",null,partial?206:200,partial?"Partial Content":"OK",
                    headers,f.createInputStream());
            }catch(Exception e){f.close();return missing();}
        }
        String mime=ext.equals("js")?"application/javascript":ext.equals("svg")?"image/svg+xml":MimeTypeMap.getSingleton().getMimeTypeFromExtension(ext);
        return new WebResourceResponse(mime,ext.matches("js|css|html|json")?"UTF-8":null,getAssets().open(name));
    }
    void js(String command){runOnUiThread(()->{if(page!=null&&!isFinishing())page.evaluateJavascript(command,null);});}
    void notice(String s){js("window.toast&&toast("+JSONObject.quote(s)+")");}
    void say(String text,String lang){
        if(speechFailed){missingVoice(lang,text);return;}
        if(!speechReady){queued=text;queuedLang=lang;return;}
        Locale l=Locale.forLanguageTag(lang);
        if(tts.setLanguage(l)<0 || tts.getVoice()==null || tts.getVoice().isNetworkConnectionRequired()){missingVoice(lang,text);return;}
        if(tts.speak(text,TextToSpeech.QUEUE_FLUSH,null,"read")<0)missingVoice(lang,text);
    }
    void choose(int code){
        Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(code==VIDEO?"video/*":"*/*");
        i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION|Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try{startActivityForResult(i,code);}catch(Exception e){notice("未找到系统文件选择器");}
    }
    static String read(InputStream input,int max)throws IOException{
        try(InputStream src=input;ByteArrayOutputStream out=new ByteArrayOutputStream()){
            byte[] buffer=new byte[8192];int n;
            while((n=src.read(buffer))!=-1){if(out.size()+n>max)throw new IOException();out.write(buffer,0,n);}
            return out.toString("UTF-8");
        }
    }
    @Override protected void onActivityResult(int code,int result,Intent data){
        super.onActivityResult(code,result,data);
        if(code==80){if(android.provider.Settings.canDrawOverlays(this))captions();else notice("未授权悬浮窗");return;}
        if(result!=RESULT_OK||data==null)return;
        if(code==82){
            try{
                startForegroundService(new Intent(this,CaptionService.class).putExtra("consent",data).putExtra("bilingual",bilingual).putExtra("speakers",tag).putExtra("hold",hold));
                js("closeSheet()");
            }catch(Exception e){notice("无法开启字幕，请在应用前台操作");}
            return;
        }
        Uri uri=data.getData();
        if(uri==null||!"content".equals(uri.getScheme()))return;
        worker.execute(()->{
            try{
                if(code==SUB){
                    String text=read(getContentResolver().openInputStream(uri),2*1024*1024);
                    js("subtitleFile("+JSONObject.quote(text)+")");
                }else if(code==VIDEO){
                    String title="本地视频";
                    try(Cursor c=getContentResolver().query(uri,new String[]{OpenableColumns.DISPLAY_NAME},null,null,null)){
                        if(c!=null&&c.moveToFirst()&&!c.isNull(0))title=c.getString(0);
                    }
                    try{getContentResolver().takePersistableUriPermission(uri,Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(SecurityException e){notice("当前文件仅本次授权，下次可能需要重新选择");}
                    String name="local-"+UUID.nameUUIDFromBytes(uri.toString().getBytes("UTF-8"))+".mp4";
                    files.edit().putString(name,uri.toString()).apply();
                    js("videoFile("+JSONObject.quote(name)+","+JSONObject.quote(title)+")");
                }
            }catch(Exception e){notice("读取失败，请选择本机视频或 UTF-8 字幕");}
        });
    }
    void changeIcon(String skin){
        String[] options={"day","night","clouds","dunes","aurora"};
        if(!Arrays.asList(options).contains(skin))return;
        int id=getResources().getIdentifier("icon_"+skin,"mipmap",getPackageName());
        setTaskDescription(new ActivityManager.TaskDescription("VocaSail 词帆",android.graphics.BitmapFactory.decodeResource(getResources(),id)));
        android.content.pm.PackageManager pm=getPackageManager();
        ComponentName active=new ComponentName(getPackageName(),"studio.lingflow.mobile."+skin);
        if(files.getString("launcher","aurora").equals(skin))return;
        pm.setComponentEnabledSetting(active,1,1);
        for(String k:options)if(!k.equals(skin))pm.setComponentEnabledSetting(new ComponentName(getPackageName(),"studio.lingflow.mobile."+k),2,1);
        files.edit().putString("launcher",skin).apply();
    }
    public final class Device{
        @JavascriptInterface public void videoHold(int seconds){
            getSharedPreferences("view",0).edit().putInt("hold",seconds).apply();
        }
        @JavascriptInterface public void cardOptions(boolean graph,boolean examples,boolean press){
            getSharedPreferences("view",0).edit().putBoolean("graph",graph).putBoolean("examples",examples).putBoolean("press",press).apply();
        }
        @JavascriptInterface public void selectedText(String s){
            if(s!=null&&!s.trim().isEmpty()&&s.length()<=4500)runOnUiThread(()->startActivity(new Intent(MainActivity.this,SelectionActivity.class).setAction(Intent.ACTION_SEND).putExtra(Intent.EXTRA_TEXT,s)));
        }
        @JavascriptInterface public void wordDetails(String key){
            LocalTranslate.pool.execute(()->js("wordExtras("+JSONObject.quote(key)+","+WordLookup.details(MainActivity.this,key)+")"));
        }
        @JavascriptInterface public void wordColors(boolean on){
            SharedPreferences p=getSharedPreferences("view",0);
            if(p.getBoolean("colors",true)!=on)p.edit().putBoolean("colors",on).apply();
        }
        @JavascriptInterface public void ready(){runOnUiThread(()->{loaded=true;selection(getIntent());});}
        @JavascriptInterface public void translate(int id,String text,String from,String to){
            runOnUiThread(()->local.translate(getApplicationContext(),text,from,to,true,(s,ok)->js("translated("+id+","+JSONObject.quote(s)+","+ok+")")));
        }
        @JavascriptInterface public void subtitleTranslation(int generation,int index,String text){
            String lang=LocalTranslate.identify(text);
            runOnUiThread(()->cueTranslator.subtitle(getApplicationContext(),text,lang.equals("auto")?"en":lang,lang.equals("zh")?"en":"zh",(value,ok)->{
                if(ok||!value.startsWith("正在"))js("cueTranslated("+generation+","+index+","+JSONObject.quote(ok?value:"")+")");
            }));
        }
        @JavascriptInterface public void definition(String word){
            LocalTranslate.pool.execute(()->js("showDefinition("+JSONObject.quote(word)+","+WordLookup.lookup(getApplicationContext(),word)+")"));
        }
        @JavascriptInterface public boolean activeCaptions(){return CaptionService.active;}
        @JavascriptInterface public void startCaptions(boolean both,int seconds,boolean speakers){
            runOnUiThread(()->{hold=seconds;bilingual=both;tag=speakers;captions();});
        }
        @JavascriptInterface public void stopCaptions(){runOnUiThread(()->stopService(new Intent(MainActivity.this,CaptionService.class)));}
        @JavascriptInterface public boolean prepareVideo(String id,int gen,double start,boolean separate){
            return ahead.start(id,gen,start,separate);
        }
        @JavascriptInterface public void classify(String file,int index,String cues){if(file.isEmpty())groups.cancel();else groups.label(file,index,cues);}
        @JavascriptInterface public void icon(String name){runOnUiThread(()->changeIcon(name));}
        @JavascriptInterface public String voices(String method,String key){return "{\"asr\":true}";}
        @JavascriptInterface public void systemVoices(){
            runOnUiThread(()->{
                for(String action:new String[]{TextToSpeech.Engine.ACTION_INSTALL_TTS_DATA,"com.android.settings.TTS_SETTINGS",android.provider.Settings.ACTION_LOCALE_SETTINGS}){
                    try{startActivity(new Intent(action));return;}catch(Exception ignored){}
                }
                notice("请在系统设置中管理语音引擎");
            });
        }
        @JavascriptInterface public void speak(String s,String lang){runOnUiThread(()->say(s,lang));}
        @JavascriptInterface public void pick(boolean sub){runOnUiThread(()->choose(sub?SUB:VIDEO));}
        @JavascriptInterface public void remove(String name){
            String uri=files.getString(name,null);
            if(uri!=null){files.edit().remove(name).apply();
                try{getContentResolver().releasePersistableUriPermission(Uri.parse(uri),Intent.FLAG_GRANT_READ_URI_PERMISSION);}catch(Exception ignored){}}
        }
        @JavascriptInterface public boolean horizontal(){return landscape();}
        @JavascriptInterface public void full(boolean b){
            runOnUiThread(()->{
                immersive=b;bars(b);
                if(b)subtitles.open();else subtitles.close();
            });
        }
        @JavascriptInterface public void caption(String text,boolean sheet){
            runOnUiThread(()->{
                if(!immersive)return;
                subtitles.setVisibility(sheet?View.INVISIBLE:View.VISIBLE);
                if(!sheet)subtitles.update(text);
            });
        }
    }
    void missingVoice(String lang,String text){notice("请在系统设置中添加对应的离线朗读语音");}
    @Override public void onBackPressed(){
        if(fullscreen!=null){leaveFull();return;}
        if(page==null){finish();return;}
        page.evaluateJavascript("window.backPage && backPage()",value->{if(!"true".equals(value))finish();});
    }
    @Override protected void onPause(){
        if(page!=null){page.evaluateJavascript("window.suspend && suspend()",null);page.onPause();}
        queued=null;if(tts!=null)tts.stop();super.onPause();
    }
    @Override protected void onStart(){super.onStart();CaptionService.visible(this,true);}
    @Override protected void onStop(){CaptionService.visible(this,false);super.onStop();}
    @Override protected void onResume(){super.onResume();if(page!=null)page.onResume();}
    @Override protected void onDestroy(){
        if(page!=null){page.destroy();page=null;}
        local.close();cueTranslator.close();groups.shutdown();ahead.shutdown();if(tts!=null)tts.shutdown();worker.shutdownNow();super.onDestroy();
    }
}
