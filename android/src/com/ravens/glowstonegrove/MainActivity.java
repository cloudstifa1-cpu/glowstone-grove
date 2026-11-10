package com.ravens.glowstonegrove;
import android.app.Activity;import android.os.Bundle;import android.os.Build;import android.os.Vibrator;import android.os.VibrationEffect;
import android.graphics.Color;import android.webkit.WebView;import android.webkit.WebSettings;import android.webkit.JavascriptInterface;import android.webkit.ValueCallback;
public class MainActivity extends Activity {
  WebView w;android.widget.FrameLayout root;android.view.View cover;
  @Override protected void onCreate(Bundle b){super.onCreate(b);
    getWindow().setStatusBarColor(Color.BLACK);getWindow().setNavigationBarColor(Color.BLACK);
    w=new WebView(this);w.setBackgroundColor(Color.parseColor("#0B1026"));
    WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(true);s.setMediaPlaybackRequiresUserGesture(false);
    w.addJavascriptInterface(new Bridge(),"Android");
    // Opening screen: the heart (same as the phone's launch screen) with "EverLife Software" above it.
    // The game loads behind it, then it switches over: at least 2 seconds, or until the game is ready.
    final long t0=android.os.SystemClock.uptimeMillis();
    w.setWebViewClient(new android.webkit.WebViewClient(){boolean done;@Override public void onPageFinished(WebView v,String u){if(done)return;done=true;
      long wait=Math.max(0,2000-(android.os.SystemClock.uptimeMillis()-t0));new android.os.Handler().postDelayed(new Runnable(){public void run(){root.removeView(cover);getWindow().setStatusBarColor(Color.parseColor("#0B1026"));getWindow().setNavigationBarColor(Color.parseColor("#0B1026"));w.requestFocus();}},wait);}});
    root=new android.widget.FrameLayout(this);root.addView(w);cover=openingScreen();cover.setClickable(true);root.addView(cover);setContentView(root);w.loadUrl("file:///android_asset/index.html");}
  android.view.View openingScreen(){float dp=getResources().getDisplayMetrics().density;
    android.widget.LinearLayout l=new android.widget.LinearLayout(this);l.setOrientation(android.widget.LinearLayout.VERTICAL);l.setGravity(android.view.Gravity.CENTER);l.setBackgroundColor(Color.BLACK);
    android.widget.TextView t=new android.widget.TextView(this);t.setText("EverLife Software");t.setTextColor(Color.WHITE);t.setTextSize(24);t.setTypeface(android.graphics.Typeface.DEFAULT_BOLD);
    t.setLetterSpacing(.12f);t.setShadowLayer(14*dp,0,0,Color.parseColor("#FFD447"));t.setGravity(android.view.Gravity.CENTER);t.setPadding(0,0,0,(int)(20*dp));
    android.widget.ImageView i=new android.widget.ImageView(this);i.setImageDrawable(getResources().getDrawable(R.mipmap.ic_launcher,getTheme()));
    l.addView(t);l.addView(i,new android.widget.LinearLayout.LayoutParams((int)(165*dp),(int)(165*dp)));return l;}
  class Bridge{@JavascriptInterface public void vibrate(int ms){Vibrator v=(Vibrator)getSystemService(VIBRATOR_SERVICE);if(v==null)return;
    if(Build.VERSION.SDK_INT>=26)v.vibrate(VibrationEffect.createOneShot(ms,VibrationEffect.DEFAULT_AMPLITUDE));else v.vibrate(ms);}}
  class Back implements ValueCallback<String>{public void onReceiveValue(String r){if(!"true".equals(r))finish();}}
  @Override public void onBackPressed(){w.evaluateJavascript("window.handleBack?handleBack():false",new Back());}
  @Override protected void onPause(){super.onPause();w.evaluateJavascript("window.appPause&&appPause()",null);w.onPause();}
  @Override protected void onResume(){super.onResume();w.onResume();w.evaluateJavascript("window.appResume&&appResume()",null);}
}
