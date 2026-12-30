package studio.lingflow.mobile;

import android.app.*;
import android.content.*;
import android.graphics.drawable.GradientDrawable;
import android.text.*;
import android.text.style.*;
import android.util.TypedValue;
import android.view.*;
import android.widget.*;
import java.util.function.*;

/** A single, non-system overlay for both the course WebView and the online player. */
final class VideoOverlay extends FrameLayout {
    private final Activity owner;
    private final TextView words;
    private final LinearLayout controls;
    private final SharedPreferences prefs;
    private final Consumer<String> lookup;
    private String cue="";
    private int font,shade;
    private boolean bilingual,enabled=true,dragged;
    private float center=.5f,bottom=0,downX,downY,x0,y0;
    private int maxWidth,maxHeight;
    private final float density;
    int dp(float value){return Math.round(value*density);}
    VideoOverlay(Activity a,FrameLayout host,Consumer<String> lookupWord,Runnable exit){
        super(a);
        owner=a;lookup=lookupWord;density=getResources().getDisplayMetrics().density;
        prefs=a.getSharedPreferences("video-overlay",0);
        controls=new LinearLayout(a);
        controls.setGravity(Gravity.CENTER);
        controls.setBackground(round(0x97051320));
        button(controls,"字幕",this::options);
        if(exit!=null)button(controls,"退出全屏",exit);
        LayoutParams tools=new LayoutParams(-2,dp(38),Gravity.TOP|(exit==null?Gravity.LEFT:Gravity.RIGHT));
        tools.setMargins(dp(10),dp(8),dp(10),0);
        addView(controls,tools);
        words=new TextView(a);
        words.setGravity(Gravity.CENTER);words.setTextAlignment(TEXT_ALIGNMENT_CENTER);
        words.setIncludeFontPadding(false);words.setTextColor(0xfff9fbff);
        words.setShadowLayer(dp(2),0,dp(1),0xe0000000);
        words.setPadding(dp(13),dp(7),dp(13),dp(7));
        words.setLineSpacing(dp(2),1);
        words.setOnTouchListener((v,e)->touch(e));
        words.setOnClickListener(v->options());
        words.setVerticalScrollBarEnabled(false);
        words.setVisibility(GONE);
        addView(words,new LayoutParams(-2,-2));
        setVisibility(GONE);
        host.addView(this,-1,-1);
    }
    GradientDrawable round(int color){
        GradientDrawable bg=new GradientDrawable();
        bg.setCornerRadius(dp(13));bg.setColor(color);return bg;
    }
    void button(LinearLayout box,String text,Runnable task){
        Button b=new Button(owner,null,android.R.attr.borderlessButtonStyle);
        b.setMinWidth(0);b.setMinimumWidth(0);b.setTextSize(13);b.setTextColor(0xffeaffff);
        b.setPadding(dp(13),0,dp(13),0);b.setText(text);b.setOnClickListener(v->task.run());
        box.addView(b,-2,-1);
    }
    void open(){
        if(getVisibility()!=VISIBLE){
            font=prefs.getInt("font",21);shade=prefs.getInt("shade",66);
            bilingual=prefs.getBoolean("bilingual",true);
            enabled=true;center=.5f;bottom=0;cue="";
            setVisibility(VISIBLE);format();
        }
        bringToFront();
    }
    void close(){setVisibility(GONE);cue="";words.setVisibility(GONE);}
    void update(String text){
        if(getVisibility()!=VISIBLE)return;
        String s=text==null?"":text.trim();
        if(!s.equals(cue)){cue=s;format();}
    }
    /** Native caption panel never intercepts video taps outside the visible controls. */
    private boolean touch(MotionEvent e){
        float dx=e.getRawX()-downX,dy=e.getRawY()-downY;
        switch(e.getActionMasked()){
            case MotionEvent.ACTION_DOWN:
                downX=e.getRawX();downY=e.getRawY();x0=words.getX();y0=words.getY();dragged=false;break;
            case MotionEvent.ACTION_MOVE:
                if(!dragged&&Math.hypot(dx,dy)<ViewConfiguration.get(owner).getScaledTouchSlop())break;
                dragged=true;
                if(words.getLayout()!=null&&words.getLayout().getHeight()>words.getHeight()-dp(14)&&Math.abs(dy)>Math.abs(dx)){
                    int max=words.getLayout().getHeight()-words.getHeight()+dp(14);
                    words.scrollTo(0,Math.max(0,Math.min(max,words.getScrollY()-(int)dy)));downY=e.getRawY();break;
                }
                center=Math.max(0,Math.min(1,(x0+dx+words.getWidth()/2f)/Math.max(1,getWidth())));
                bottom=Math.max(0,Math.min(1,1-(y0+dy+words.getHeight()+gap())/Math.max(1,getHeight())));
                position();break;
            case MotionEvent.ACTION_UP:
                if(!dragged){
                    String token=WordLookup.hit(words,e.getX(),e.getY());
                    if(token!=null)lookup.accept(token);else words.performClick();
                }
                break;
        }
        return true;
    }
    int gap(){return Math.max(dp(14),Math.min(dp(42),getHeight()/12));}
    void position(){
        int w=words.getWidth(),h=words.getHeight();
        words.setX(Math.max(dp(8),Math.min(getWidth()-dp(8)-w,getWidth()*center-w/2f)));
        words.setY(Math.max(dp(50),getHeight()*(1-bottom)-gap()-h));
    }
    @Override protected void onLayout(boolean changed,int l,int t,int r,int b){
        super.onLayout(changed,l,t,r,b);position();
    }
    @Override protected void onSizeChanged(int w,int h,int oldW,int oldH){
        super.onSizeChanged(w,h,oldW,oldH);
        maxWidth=Math.max(1,w-dp(24));maxHeight=Math.max(dp(50),h*48/100);
        post(this::format);
    }
    void format(){
        if(!enabled||cue.isEmpty()||maxWidth<=0){words.setVisibility(GONE);return;}
        StringBuilder en=new StringBuilder(),zh=new StringBuilder();
        for(String s:cue.split("\n")){
            s=s.trim().replaceAll("\\s+"," ");
            if(s.isEmpty())continue;
            StringBuilder dest=java.util.regex.Pattern.compile("[一-鿿ぁ-ヺ가-힣]").matcher(s).find()?zh:en;
            if(dest.length()>0)dest.append(' ');
            dest.append(s);
        }
        if(en.length()==0){en.append(zh);zh.setLength(0);}
        if(!bilingual)zh.setLength(0);
        SpannableStringBuilder text=new SpannableStringBuilder(WordColors.paint(owner,en.toString()));
        if(zh.length()>0){
            text.append('\n');int sep=text.length();text.append(zh);
            text.setSpan(new RelativeSizeSpan(.81f),sep,text.length(),33);
            text.setSpan(new ForegroundColorSpan(0xffe5eef8),sep,text.length(),33);
        }
        words.setTextSize(TypedValue.COMPLEX_UNIT_DIP,font);
        float longest=Math.max(words.getPaint().measureText(en.toString()),.81f*words.getPaint().measureText(zh.toString()));
        float ratio=Math.min(1,(maxWidth-dp(28))/Math.max(1f,longest));
        float size=Math.max(Math.max(14,font*.74f),font*ratio);
        words.setTextSize(TypedValue.COMPLEX_UNIT_DIP,size);
        words.setBackground(round((shade*255/100<<24)|0x020e1b));
        words.setMaxWidth(maxWidth);words.setMaxHeight(maxHeight);
        words.setText(text);words.scrollTo(0,0);words.setVisibility(VISIBLE);
        words.requestLayout();
    }
    void slider(LinearLayout panel,String name,int min,int max,int value,IntConsumer changed){
        LinearLayout row=new LinearLayout(owner);row.setGravity(Gravity.CENTER_VERTICAL);
        TextView label=new TextView(owner);label.setText(name+"  "+value);row.addView(label,dp(95),-2);
        SeekBar bar=new SeekBar(owner);bar.setMax(max-min);bar.setProgress(value-min);
        row.addView(bar,new LinearLayout.LayoutParams(0,dp(42),1));
        bar.setOnSeekBarChangeListener(new SeekBar.OnSeekBarChangeListener(){
            public void onStartTrackingTouch(SeekBar b){}
            public void onStopTrackingTouch(SeekBar b){}
            public void onProgressChanged(SeekBar b,int n,boolean fromUser){
                label.setText(name+"  "+(n+min));changed.accept(n+min);format();
            }
        });
        panel.addView(row);
    }
    void options(){
        if(owner.isFinishing())return;
        LinearLayout panel=new LinearLayout(owner);panel.setOrientation(LinearLayout.VERTICAL);
        panel.setPadding(dp(20),dp(10),dp(20),0);
        slider(panel,"字号",14,36,font,n->{font=n;prefs.edit().putInt("font",n).apply();});
        slider(panel,"不透明度",0,100,shade,n->{shade=n;prefs.edit().putInt("shade",n).apply();});
        CheckBox both=new CheckBox(owner);both.setChecked(bilingual);both.setText("显示中文翻译");panel.addView(both);
        both.setOnCheckedChangeListener((v,on)->{bilingual=on;prefs.edit().putBoolean("bilingual",on).apply();format();});
        ScrollView scroll=new ScrollView(owner);scroll.addView(panel);
        AlertDialog dialog=new AlertDialog.Builder(owner).setView(scroll)
            .setNeutralButton(enabled?"隐藏字幕":"显示字幕",(d,i)->{enabled=!enabled;format();})
            .setNegativeButton("底部居中",(d,i)->{center=.5f;bottom=0;enabled=true;format();position();})
            .setPositiveButton("完成",null).create();
        dialog.show();
        dialog.getWindow().setLayout(Math.min(dp(410),getWidth()-dp(12)),-2);
    }
}
