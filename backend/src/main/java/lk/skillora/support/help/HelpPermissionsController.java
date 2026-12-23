package lk.skillora.support.help;

import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
class HelpPermissionsController {
    private final ContentAccess access;

    HelpPermissionsController(ContentAccess access) {
        this.access = access;
    }

    record Permissions(boolean canManage) {}

    @GetMapping("/api/v1/help/permissions")
    Permissions permissions(@AuthenticationPrincipal Jwt jwt) {
        return new Permissions(access.canManage(UUID.fromString(jwt.getSubject()), jwt.getClaimAsStringList("roles")));
    }
}
