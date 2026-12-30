package studio.lingflow.mobile;

import android.content.Context;
import android.text.*;
import android.text.style.ForegroundColorSpan;
import org.json.JSONObject;
import java.util.Locale;
import java.util.regex.*;

/** The same offline lexicon and dark-surface palette as the lesson WebView. */
final class WordColors {
    private static volatile JSONObject index;
    private static final Pattern word=Pattern.compile("[A-Za-z]+(?:['’\\-][A-Za-z]+)*");
    private static synchronized JSONObject load(Context context){
        if(index==null){
            try{
                String js=MainActivity.read(context.getAssets().open("parts.js"),5000000);
                index=new JSONObject(js.substring(js.indexOf('{')));
            }catch(Exception bad){index=new JSONObject();}
        }
        return index;
    }
    static CharSequence paint(Context ctx,String text){
        if(text==null||text.isEmpty()||!ctx.getSharedPreferences("view",0).getBoolean("colors",true))return text;
        JSONObject idx=index==null?load(ctx):index;
        SpannableString out=new SpannableString(text);
        Matcher m=word.matcher(text);
        while(m.find()){
            String token=m.group().toLowerCase(Locale.ROOT).replace('’','\'');
            String pos=idx.optString(token,"");
            if(pos.isEmpty())pos=token.endsWith("ly")?"adv":token.endsWith("ed")||token.endsWith("ing")?"verb":"other";
            int ink;
            switch(pos){
                case "noun":ink=0xff7fc7ff;break;
                case "verb":ink=0xffff9777;break;
                case "adj":ink=0xffc3abff;break;
                case "adv":ink=0xffffce6b;break;
                case "pron":ink=0xffff94c6;break;
                default:ink=0xff6fe6c8;
            }
            out.setSpan(new ForegroundColorSpan(ink),m.start(),m.end(),Spanned.SPAN_EXCLUSIVE_EXCLUSIVE);
        }
        return out;
    }
}
