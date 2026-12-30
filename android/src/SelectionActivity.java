package studio.lingflow.mobile;

import android.app.*;
import android.content.*;
import android.os.Bundle;
import android.widget.*;
import android.view.*;
import android.graphics.drawable.GradientDrawable;
import java.util.*;
import android.graphics.Color;

public final class SelectionActivity extends Activity {
    final LocalTranslate model=new LocalTranslate();
    String text,translation="",to,from;
    TextView result;
    int dp(int n){return Math.round(n*getResources().getDisplayMetrics().density);}
    TextView label(LinearLayout box,String s,int size,int color){
        TextView v=new TextView(this);v.setText(s);v.setTextSize(size);v.setTextColor(color);
        v.setPadding(0,dp(5),0,dp(6));v.setTextIsSelectable(true);box.addView(v,-1,-2);return v;
    }
    void action(LinearLayout box,String title,Runnable callback){
        Button b=new Button(this,null,android.R.attr.borderlessButtonStyle);
        b.setAllCaps(false);b.setMinimumWidth(0);b.setMinWidth(0);
        b.setTextColor(0xff77ede2);b.setText(title);b.setPadding(2,0,2,0);
        b.setOnClickListener(v->callback.run());
        box.addView(b,new LinearLayout.LayoutParams(0,dp(44),1));
    }
    @Override public void onCreate(Bundle b){
        super.onCreate(b);
        Intent request=getIntent();
        CharSequence input=request.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT);
        if(input==null||input.length()==0)input=request.getCharSequenceExtra(Intent.EXTRA_TEXT);
        // Accept plain shared text. Never open a URI or fetch the contents of a link.
        ClipData clip=request.getClipData();
        if((input==null||input.length()==0)&&clip!=null&&clip.getItemCount()>0)
            input=clip.getItemAt(0).getText();
        if((input==null||input.length()==0)&&request.hasExtra(Intent.EXTRA_HTML_TEXT)){
            String html=request.getStringExtra(Intent.EXTRA_HTML_TEXT);
            if(html!=null&&html.length()<=30000)input=android.text.Html.fromHtml(html,android.text.Html.FROM_HTML_MODE_COMPACT);
        }
        setResult(RESULT_CANCELED);
        if(input==null||input.toString().trim().isEmpty()){finish();return;}
        text=input.toString().trim();
        if(text.length()>4500){Toast.makeText(this,"请选取不超过 4500 个字符",Toast.LENGTH_LONG).show();finish();return;}
        from=LocalTranslate.identify(text);to="zh".equals(from)?"en":"zh";
        LinearLayout card=new LinearLayout(this);card.setOrientation(LinearLayout.VERTICAL);card.setPadding(dp(18),dp(12),dp(18),dp(6));
        GradientDrawable bg=new GradientDrawable();bg.setColor(0xff10243a);bg.setCornerRadius(dp(22));card.setBackground(bg);
        getWindow().setBackgroundDrawableResource(android.R.color.transparent);
        ScrollView sc=new ScrollView(this);sc.addView(card);setContentView(sc);
        getWindow().setLayout(Math.min(dp(500),getResources().getDisplayMetrics().widthPixels-dp(26)),ViewGroup.LayoutParams.WRAP_CONTENT);
        setFinishOnTouchOutside(true);
        label(card,"LingFlow  ·  划词翻译",15,0xff73e5dc);
        TextView original=label(card,text,16,0xffbfcede);original.setText(WordColors.paint(this,text));original.setMaxLines(6);original.setEllipsize(android.text.TextUtils.TruncateAt.END);
        result=label(card,"正在查询…",19,Color.WHITE);
        LinearLayout actions=new LinearLayout(this);card.addView(actions,-1,-2);
        action(actions,"重试",this::load);
        action(actions,"复制",()->{if(!translation.isEmpty())((ClipboardManager)getSystemService(CLIPBOARD_SERVICE)).setPrimaryClip(ClipData.newPlainText("译文",translation));});
        action(actions,"应用内",()->{startActivity(new Intent(this,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP|Intent.FLAG_ACTIVITY_SINGLE_TOP).putExtra("selection",text));finish();});
        action(actions,"关闭",this::finish);
        load();
    }
    void load(){
        translation="";result.setText("正在查询…");
        model.translate(getApplicationContext(),text,from,to,true,(s,ok)->{
            result.setText(ok&&"en".equals(to)?WordColors.paint(this,s):s);if(ok)translation=s;
        });
    }
    @Override protected void onDestroy(){model.close();super.onDestroy();}
}
