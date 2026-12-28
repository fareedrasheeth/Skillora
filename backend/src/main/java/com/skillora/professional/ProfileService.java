package com.skillora.professional;

import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import java.time.Clock;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileService {

    public record UpdateProfileCommand(String fullName, String trade, String phone, String location,
                                       String experience, String serviceCategory, String serviceCategoryId) {}

    private final AccountRepository accounts;
    private final ProfessionalProfileRepository profiles;
    private final ServiceCategoryRepository categories;
    private final PortfolioService portfolioService;
    private final VerificationService verificationService;
    private final Clock clock;

    public ProfileService(AccountRepository accounts, ProfessionalProfileRepository profiles,
                          ServiceCategoryRepository categories, PortfolioService portfolioService,
                          VerificationService verificationService, Clock clock) {
        this.accounts = accounts;
        this.profiles = profiles;
        this.categories = categories;
        this.portfolioService = portfolioService;
        this.verificationService = verificationService;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<ProfessionalDtos.CategoryView> listCategories() {
        return categories.findByActiveTrueOrderByNameAsc().stream()
                .map(c -> new ProfessionalDtos.CategoryView(c.getId(), c.getSlug(), c.getName(), c.getDescription()))
                .toList();
    }

    @Transactional
    public ProfessionalProfile getOrCreateProfile(UUID accountId) {
        return profiles.findById(accountId)
                .orElseGet(() -> profiles.save(new ProfessionalProfile(accountId, clock.instant())));
    }

    @Transactional
    public ProfessionalDtos.ProfileView getProfile(CurrentAccount current) {
        Account account = accounts.findById(current.id()).orElseThrow(ApiException::notFound);
        ProfessionalProfile profile = getOrCreateProfile(current.id());
        ProfessionalDtos.PortfolioView portfolio = portfolioService.getPortfolio(current);
        ProfessionalDtos.VerificationView verification = verificationService.getStatus(current);
        return toView(account, profile, portfolio, verification);
    }

    @Transactional
    public ProfessionalDtos.ProfileView updateProfile(CurrentAccount current, UpdateProfileCommand cmd) {
        String fullName = trim(cmd.fullName());
        String trade = trim(cmd.trade());
        String phone = trim(cmd.phone());
        String location = trim(cmd.location());
        String experience = trim(cmd.experience());

        Map<String, String> errors = new LinkedHashMap<>();
        if (fullName.isEmpty()) errors.put("fullName", "Enter your full name.");
        if (trade.isEmpty()) errors.put("trade", "Enter your trade or profession.");
        if (phone.replaceAll("\\D", "").length() < 7) errors.put("phone", "Enter a valid phone number.");
        if (location.isEmpty()) errors.put("location", "Enter your primary service area.");
        if (experience.isEmpty()) errors.put("experience", "Enter your years of experience.");
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        Account account = accounts.findById(current.id()).orElseThrow(ApiException::notFound);
        ProfessionalProfile profile = getOrCreateProfile(current.id());
        var now = clock.instant();

        account.setFullName(fullName);
        account.setTrade(trade);
        account.setPhone(phone);
        account.setLocation(location);
        account.setExperience(experience);
        account.touch(now);
        accounts.save(account);

        String catId = trim(cmd.serviceCategoryId());
        if (!catId.isEmpty()) {
            ServiceCategory cat = categories.findById(catId)
                    .orElseThrow(() -> ApiException.validation("serviceCategoryId", "Select a valid service category."));
            profile.setServiceCategoryId(cat.getId());
            profile.setServiceCategoryName(cat.getName());
        } else if (!trim(cmd.serviceCategory()).isEmpty()) {
            profile.setServiceCategoryName(trim(cmd.serviceCategory()));
        }
        profile.touch(now);
        profiles.save(profile);

        return getProfile(current);
    }

    @Transactional
    public Map<String, String> selectPrimaryCategory(CurrentAccount current, String categoryId) {
        String cleanId = trim(categoryId);
        if (cleanId.isEmpty()) {
            throw ApiException.validation("categoryId", "A service category ID is required.");
        }
        ServiceCategory cat = categories.findById(cleanId)
                .filter(ServiceCategory::isActive)
                .orElseThrow(() -> ApiException.validation("categoryId", "Select a valid service category."));

        ProfessionalProfile profile = getOrCreateProfile(current.id());
        profile.setServiceCategoryId(cat.getId());
        profile.setServiceCategoryName(cat.getName());
        profile.touch(clock.instant());
        profiles.save(profile);

        return Map.of("serviceCategoryId", cat.getId(), "serviceCategory", cat.getName());
    }

    @Transactional
    public ProfessionalDtos.DashboardView getDashboard(CurrentAccount current, ScheduleService scheduleService,
                                                       QuoteService quoteService) {
        ProfessionalDtos.ProfileView profile = getProfile(current);
        List<ProfessionalDtos.ScheduleEventView> events = scheduleService.listSchedule(current).events();
        List<ProfessionalDtos.ServiceRequestView> requests = quoteService.listAllVisibleRequests(current);
        long openRequestCount = requests.stream().filter(r -> r.quote() == null).count();
        ProfessionalDtos.ScheduleEventView nextBooking = events.stream()
                .filter(e -> "booking".equals(e.kind())
                        && !"declined".equals(e.status())
                        && !"cancelled".equals(e.status())
                        && !"completed".equals(e.status()))
                .min(Comparator.comparing(ProfessionalDtos.ScheduleEventView::day)
                        .thenComparing(ProfessionalDtos.ScheduleEventView::start))
                .orElse(null);
        boolean complete = nonBlank(profile.fullName())
                && nonBlank(profile.trade())
                && nonBlank(profile.phone())
                && nonBlank(profile.location())
                && nonBlank(profile.experience())
                && nonBlank(profile.serviceCategory());
        return new ProfessionalDtos.DashboardView(profile, events, requests, openRequestCount, nextBooking, complete);
    }

    private static ProfessionalDtos.ProfileView toView(Account a, ProfessionalProfile p,
                                                       ProfessionalDtos.PortfolioView portfolio,
                                                       ProfessionalDtos.VerificationView verification) {
        return new ProfessionalDtos.ProfileView(
                a.getId().toString(),
                a.getEmail(),
                a.getFullName(),
                a.getPhone(),
                a.getTrade(),
                a.getLocation(),
                a.getExperience(),
                p.getServiceCategoryName(),
                p.getServiceCategoryId(),
                portfolio.skills(),
                portfolio.skillIds(),
                portfolio.portfolioSamples(),
                verification,
                Set.copyOf(a.getRoles()),
                a.getStatus().name(),
                p.isVerified(),
                p.getVersion());
    }

    private static String trim(String v) { return v == null ? "" : v.trim(); }
    private static boolean nonBlank(String v) { return v != null && !v.isBlank(); }
}
