package com.futex.cashflow;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
  @Override
  public void onCreate(Bundle savedInstanceState) {
    registerPlugin(MyUpdaterPlugin.class);
    super.onCreate(savedInstanceState);
  }
}
