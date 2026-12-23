package org.alltagshub.connect;

import java.net.URI;
import java.util.Objects;

/** A single in-memory session generation. Callbacks are accepted only for the current
 * server/account and refresh attempt. The access token never leaves memory. */
final class TokenSession {
    private URI origin;
    private String account,access,refresh;
    private long epoch,expires,refreshSequence,activeRefresh;
    private boolean refreshing;
    synchronized long replace(String server,String verifiedAccount,String accessToken,String refreshToken,long now,long ttlSeconds){
        URI next=Endpoint.origin(server);
        if(verifiedAccount==null||verifiedAccount.trim().isEmpty()||verifiedAccount.length()>256)throw new IllegalArgumentException("Invalid account");
        validate(accessToken);validate(refreshToken);
        long deadline=deadline(now,ttlSeconds);
        clear();origin=next;account=verifiedAccount;access=accessToken;refresh=refreshToken;expires=deadline;
        return epoch;
    }
    /** After an app start only the stored refresh token exists; the first use fetches an access token. */
    synchronized long restore(String server,String verifiedAccount,String refreshToken){
        URI next=Endpoint.origin(server);
        if(verifiedAccount==null||verifiedAccount.trim().isEmpty()||verifiedAccount.length()>256)throw new IllegalArgumentException("Invalid account");
        validate(refreshToken);
        clear();origin=next;account=verifiedAccount;refresh=refreshToken;
        return epoch;
    }
    /** Seconds the current access token stays valid, or 0. */
    synchronized long remaining(long now){return access==null||now<0||now>=expires?0:(expires-now)/1000L;}
    private static void validate(String value){
        if(value==null||value.trim().isEmpty()||value.length()>16384||value.codePoints().anyMatch(Character::isISOControl))
            throw new IllegalArgumentException("Invalid token");
    }
    private static long deadline(long now,long ttl){
        if(now<0||ttl<1||ttl>86400)throw new IllegalArgumentException("Invalid expiry");
        return Math.addExact(now,Math.multiplyExact(ttl,1000L));
    }
    synchronized String access(long now){
        if(now<0||now>=expires||access==null)return null;
        return access;
    }
    synchronized long beginRefresh(){
        if(refresh==null||refreshing)throw new IllegalStateException("Refresh unavailable");
        refreshing=true;activeRefresh=++refreshSequence;return activeRefresh;
    }
    synchronized HaTokenRequest refreshRequest(long ticket,URI client){
        if(ticket!=activeRefresh||!refreshing)throw new IllegalStateException("Stale refresh");
        return HaTokenRequest.refresh(origin,client,refresh);
    }
    synchronized boolean finishRefresh(long ticket,String next,long now,long ttl){
        if(ticket!=activeRefresh||!refreshing)return false;
        validate(next);long deadline=deadline(now,ttl);
        access=next;expires=deadline;refreshing=false;activeRefresh=0;return true;
    }
    synchronized void refreshRejected(long ticket){if(ticket==activeRefresh&&refreshing)clear();}
    synchronized void refreshUnavailable(long ticket){if(ticket==activeRefresh){refreshing=false;activeRefresh=0;}}
    synchronized HaTokenRequest logout(){
        HaTokenRequest request=refresh==null?null:HaTokenRequest.revoke(origin,refresh);
        clear();return request;
    }
    synchronized boolean current(long generation,String server,String verifiedAccount){
        return generation==epoch&&origin!=null&&origin.equals(Endpoint.origin(server))&&Objects.equals(account,verifiedAccount);
    }
    synchronized void clear(){epoch++;origin=null;account=null;access=null;refresh=null;expires=0;refreshing=false;activeRefresh=0;}
}
