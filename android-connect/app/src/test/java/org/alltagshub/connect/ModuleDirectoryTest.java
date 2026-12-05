package org.alltagshub.connect;
import org.junit.Test;
import java.util.HashSet;
import java.util.Set;
import static org.junit.Assert.*;
public class ModuleDirectoryTest {
    @Test public void groupsCoverAllRoutesExactlyOnce(){
        Set<Integer> seen=new HashSet<>();
        for(int[] group:ModuleDirectory.groups())for(int index:group){
            assertTrue(index>=0&&index<Endpoint.VIEWS.size());assertTrue(seen.add(index));
        }
        assertEquals(Endpoint.VIEWS.size(),seen.size());
    }
}
