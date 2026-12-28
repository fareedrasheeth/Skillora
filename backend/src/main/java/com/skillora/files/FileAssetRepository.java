package com.skillora.files;

import java.util.Collection;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FileAssetRepository extends JpaRepository<FileAsset, UUID> {
    List<FileAsset> findByParentTypeAndParentId(String parentType, String parentId);
    List<FileAsset> findByIdIn(Collection<UUID> ids);
}
