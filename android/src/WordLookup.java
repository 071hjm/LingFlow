package studio.lingflow.mobile;

import android.app.*;
import android.content.Context;
import android.view.*;
import android.widget.*;
import android.text.Layout;
import java.util.*;
import java.util.regex.*;
import org.json.*;

final class WordLookup {
    static final Pattern token=Pattern.compile("[A-Za-z]+(?:['’\\-][A-Za-z]+)*");
    static final android.util.LruCache<String,JSONObject> cache=new android.util.LruCache<>(3);
    static String hit(TextView v,float rawX,float rawY){
        Layout layout=v.getLayout();
        if(layout==null)return null;
        float x=rawX-v.getTotalPaddingLeft()+v.getScrollX(),y=rawY-v.getTotalPaddingTop()+v.getScrollY();
        if(y<0||y>=layout.getHeight())return null;
        int line=layout.getLineForVertical((int)y);
        if(x<layout.getLineLeft(line)||x>layout.getLineRight(line))return null;
        int offset=layout.getOffsetForHorizontal(line,x);
        Matcher m=token.matcher(v.getText());
        while(m.find()){
            if(m.start()>offset)break;
            if(offset<=m.end())return m.group();
        }
        return null;
    }
    static final android.util.LruCache<String,JSONObject> rich=new android.util.LruCache<>(2);
    static JSONObject details(Context c,String key){
        try{
            for(int pass=0;pass<2;pass++){
                if(!key.matches("[a-z][a-z'-]*"))break;
                String initial=key.substring(0,1);
                JSONObject group=rich.get(initial);
                if(group==null){
                    group=new JSONObject(MainActivity.read(c.getAssets().open("details/"+initial+".json"),4000000));
                    rich.put(initial,group);
                }
                JSONObject card=group.optJSONObject(key);
                if(card!=null)return card;
                String root=lookup(c,key).optString(2);
                if(key.equals(root))break;
                key=root;
            }
        }catch(Exception ignored){}
        return new JSONObject();
    }
    static JSONArray entry(Context ctx,String key)throws Exception{
        String initial=key.substring(0,1);
        if(!initial.matches("[a-z]"))return null;
        JSONObject obj=cache.get(initial);
        if(obj==null){
            obj=new JSONObject(MainActivity.read(ctx.getAssets().open("words/"+initial+".json"),5000000));
            cache.put(initial,obj);
        }
        return obj.optJSONArray(key);
    }
    static JSONArray lookup(Context c,String key){
        String sound="",definition="",lemma="";
        try{
            JSONArray row=entry(c,key);
            if(row!=null){
                definition=row.optString(0);sound=row.optString(1);lemma=row.optString(2);
                if(definition.isEmpty()&&!lemma.isEmpty()){
                    JSONArray base=entry(c,lemma);
                    if(base!=null)definition=base.optString(0);
                }
            }
        }catch(Exception ignored){}
        return new JSONArray().put(definition).put(sound).put(lemma);
    }
}
