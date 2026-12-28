package com.skillora.career;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TrainingResourceRepository extends JpaRepository<TrainingResource, String> {
    Page<TrainingResource> findByActiveTrueAndReviewedTrue(Pageable pageable);
    List<TrainingResource> findByActiveTrueAndReviewedTrueOrderByIdAsc();
}
