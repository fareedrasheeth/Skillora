package com.skillora.identity.security;

/** Role names seeded by migration V1 (also the Spring authorities without the {@code ROLE_} prefix). */
public final class Roles {
    public static final String CUSTOMER = "CUSTOMER";
    public static final String PROFESSIONAL = "PROFESSIONAL";
    public static final String COMPANY = "COMPANY";
    public static final String CUSTOMER_SUPPORT_OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    public static final String ADMINISTRATOR = "ADMINISTRATOR";

    private Roles() {}
}
