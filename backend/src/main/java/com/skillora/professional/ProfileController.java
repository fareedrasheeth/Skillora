package com.skillora.professional;

import com.skillora.identity.security.CurrentAccount;
import java.util.Map;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class ProfileController {

    public record UpdateProfileRequest(String fullName, String trade, String phone, String location,
                                       String experience, String serviceCategory, String serviceCategoryId) {}

    public record SelectCategoryRequest(String categoryId, String serviceCategory) {}

    private final ProfileService profiles;
    private final ScheduleService schedule;
    private final QuoteService quotes;

    public ProfileController(ProfileService profiles, ScheduleService schedule, QuoteService quotes) {
        this.profiles = profiles;
        this.schedule = schedule;
        this.quotes = quotes;
    }

    @GetMapping("/service-categories")
    public Map<String, Object> categories() {
        return Map.of("items", profiles.listCategories());
    }

    @GetMapping("/professionals/me")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ProfileView me(CurrentAccount current) {
        return profiles.getProfile(current);
    }

    @PutMapping("/professionals/me")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.ProfileView updateMe(CurrentAccount current, @RequestBody UpdateProfileRequest req) {
        return profiles.updateProfile(current, new ProfileService.UpdateProfileCommand(
                req.fullName(), req.trade(), req.phone(), req.location(), req.experience(),
                req.serviceCategory(), req.serviceCategoryId()));
    }

    @PutMapping("/professionals/me/category")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public Map<String, String> selectCategory(CurrentAccount current, @RequestBody SelectCategoryRequest req) {
        return profiles.selectPrimaryCategory(current, req.categoryId());
    }

    @GetMapping("/professionals/me/dashboard")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.DashboardView dashboard(CurrentAccount current) {
        return profiles.getDashboard(current, schedule, quotes);
    }
}
