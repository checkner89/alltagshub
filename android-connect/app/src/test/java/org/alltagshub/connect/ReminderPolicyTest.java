package org.alltagshub.connect;
import org.junit.Test;
import static org.junit.Assert.*;
public class ReminderPolicyTest {
    @Test public void elapsedTimeIsIndependentOfWallClock() {
        assertEquals(301000L,ReminderPolicy.deadline(1000L,5));
        assertEquals(5L,ReminderPolicy.remainingMinutes(1000L,301000L));
        assertEquals(1L,ReminderPolicy.remainingMinutes(300999L,301000L));
        assertEquals(0L,ReminderPolicy.remainingMinutes(301000L,301000L));
    }
    @Test public void durationAndOverflowAreRejected(){
        for(int minutes:new int[]{-1,0,1441,Integer.MAX_VALUE}){
            try{ReminderPolicy.deadline(0,minutes);fail();}catch(IllegalArgumentException expected){}
        }
        try{ReminderPolicy.deadline(Long.MAX_VALUE,5);fail();}catch(ArithmeticException expected){}
    }
}
