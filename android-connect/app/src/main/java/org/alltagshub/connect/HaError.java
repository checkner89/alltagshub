package org.alltagshub.connect;

/** An answer from Home Assistant that says no. Transport problems stay an IOException. */
final class HaError extends Exception {
    private static final long serialVersionUID=1L;
    final String code;
    HaError(String code){super(code);this.code=code==null?"":code;}
}
