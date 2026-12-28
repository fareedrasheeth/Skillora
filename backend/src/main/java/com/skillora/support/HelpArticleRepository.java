package com.skillora.support;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HelpArticleRepository extends JpaRepository<HelpArticle, String> {
    List<HelpArticle> findByStatusOrderByTitleAsc(String status);
}
