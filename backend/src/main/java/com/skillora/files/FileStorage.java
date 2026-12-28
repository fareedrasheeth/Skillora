package com.skillora.files;

import java.io.IOException;
import java.io.InputStream;
import org.springframework.core.io.Resource;

/** Binary storage abstraction (local disk now; object storage can replace it). */
public interface FileStorage {
    void store(String key, InputStream data) throws IOException;
    Resource load(String key);
    void delete(String key);
}
