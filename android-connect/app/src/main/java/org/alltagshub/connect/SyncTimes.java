package org.alltagshub.connect;

import java.time.Duration;
import java.time.LocalDateTime;

/** When the daily overview is due. */
final class SyncTimes {
    private SyncTimes(){}
    static final long PAUSE=20*60_000L;
    /** After an attempt without a result, for example without network, the next one has to wait. */
    static long afterAttempt(LocalDateTime now,int hour,String shown){return Math.max(PAUSE,untilOverview(now,hour,shown));}
    /** Milliseconds until the next overview. Late by up to three hours still counts for the same day. */
    static long untilOverview(LocalDateTime now,int hour,String shown){
        LocalDateTime next=now.toLocalDate().atTime(hour,0);
        boolean seen=now.toLocalDate().toString().equals(shown);
        if(seen||now.isAfter(next.plusHours(3)))next=next.plusDays(1);
        return Math.max(0,Duration.between(now,next).toMillis());
    }
}
