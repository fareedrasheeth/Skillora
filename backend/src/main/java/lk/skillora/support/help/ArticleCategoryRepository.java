package lk.skillora.support.help;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface ArticleCategoryRepository extends JpaRepository<ArticleCategory, UUID> {

    @Query("""
            select c from ArticleCategory c
            where c.active = true or :includeInactive = true
            order by c.normalizedName, c.id
            """)
    List<ArticleCategory> listCategories(boolean includeInactive);

    // Keep the category active until the draft is saved, while allowing other authors to use it.
    @Lock(LockModeType.PESSIMISTIC_READ)
    Optional<ArticleCategory> findByIdAndActiveTrue(UUID id);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from ArticleCategory c where c.id = :id")
    Optional<ArticleCategory> findForUpdate(UUID id);
}
