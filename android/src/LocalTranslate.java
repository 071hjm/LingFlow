package studio.lingflow.mobile;

import android.content.Context;
import android.os.Handler;
import android.os.Looper;

import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Local course dictionary and on-device machine translation. No text is sent to a translation API. */
final class LocalTranslate {
    interface Listener {void result(String text,boolean finished);}
    static final ExecutorService pool=Executors.newSingleThreadExecutor();
    static JSONObject pairs;
    static final Handler main=new Handler(Looper.getMainLooper());
    private volatile int version;
    void close(){version++;}
    static String identify(String text){
        if(text.matches("(?s).*[ぁ-ヺ].*"))return "ja";
        if(text.matches("(?s).*[\u0e00-\u0e7f].*"))return "th";
        if(text.matches("(?s).*[가-힣].*"))return "ko";
        if(text.matches("(?s).*[一-鿿].*"))return "zh";
        if(text.matches("(?s).*[\u0600-\u06ff].*"))return "ar";
        if(text.matches("(?s).*[а-яА-Я].*"))return "ru";
        return "auto";
    }
    void subtitle(Context app,String text,String source,String target,Listener cb){
        String key=text.toLowerCase(Locale.ROOT).replaceAll("[!?., ]+$","");
        if(target.equals("zh")&&key.matches("[a-z']+")){
            String quick=null;
            switch(key){
                case "hi":case "hello":quick="你好";break;
                case "thanks":quick="谢谢";break;
                case "okay":case "ok":quick="好的";break;
                case "sorry":quick="抱歉";break;
                case "yes":case "yeah":quick="是的";break;
                case "no":quick="不";break;
                case "right":quick="对";break;
                case "sure":quick="当然";break;
                case "please":quick="请";break;
            }
            if(quick!=null){version++;cb.result(quick,true);return;}
        }
        translate(app,text,source,target,true,(s,ok)->{
            if(ok&&target.equals("zh")&&key.matches("[a-z']+"))s=s.replaceFirst("^[a-z]+[.]\\s*","").split("[\\n；]")[0];
            cb.result(s,ok);
        });
    }
    void translate(Context app,String text,String source,String target,boolean install,Listener cb){
        final int n=++version;
        String hint=source.equals("auto")?identify(text):source;
        pool.execute(()->{
            String exact="";
            try{
                if(pairs==null)pairs=new JSONObject(MainActivity.read(app.getAssets().open("pairs.json"),12000000));
                String key=text.trim().toLowerCase(Locale.ROOT).replaceAll("[.?!。！？]+$","");
                if((hint.equals("en")||hint.equals("auto"))&&target.equals("zh"))exact=pairs.optString("en:"+key);
                if(exact.isEmpty()&&(hint.equals("en")||hint.equals("auto"))&&target.equals("zh")&&key.matches("[a-z]+(?:['-][a-z]+)*"))
                    exact=WordLookup.lookup(app,key).optString(0);
                if(exact.isEmpty())exact=pairs.optString(hint+":"+target+":"+key);
            }catch(Exception ignored){}
            String hit=exact;
            main.post(()->{
                if(n!=version)return;
                if(!hit.isEmpty()){cb.result(hit,true);return;}
                if(target.equals("zh")&&(hint.equals("en")||hint.equals("auto")&&text.matches("[\\x00-\\x7F’“”–—…]+"))&&text.length()<=500){
                    cb.result("正在本机翻译…",false);
                    Opus.queue.execute(()->{
                        if(n!=version)return;
                        try{
                            String value=Opus.translate(app,text);
                            main.post(()->{if(n==version)cb.result(value,true);});
                        }catch(Exception|LinkageError e){
                            android.util.Log.w("VocaSailOpus",e.getClass().getSimpleName());
                            main.post(()->{if(n==version)start(text,"en","zh",install,cb,n);});
                        }
                    });
                    return;
                }

                start(text,hint,target,install,cb,n);
            });
        });
    }
    void start(String text,String from,String to,boolean install,Listener cb,int n){
        if(n==version) cb.result("暂无离线译文。试试英文短句或词库内的词语。",false);
    }
}
