package org.alltagshub.connect;

/** A single local, approximate reminder; independent of any HA account. */
public final class ReminderPolicy {
    private ReminderPolicy() {}
    public static final int[] MINUTES = {5,15,30,60};
    public static long deadline(long elapsed, int minutes) {
        if (elapsed < 0 || minutes < 1 || minutes > 1440)
            throw new IllegalArgumentException("Invalid reminder duration");
        return Math.addExact(elapsed, minutes * 60_000L);
    }
    public static long remainingMinutes(long elapsed,long deadline) {
        if (elapsed < 0 || deadline <= elapsed) return 0;
        return 1+(deadline-elapsed-1)/60_000L;
    }
}
