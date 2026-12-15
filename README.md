# Skillora Contribution Tracker - Zaara

**Module:** Admin, Trust and Service Governance

## Contribution Checklist

Check off completed work and add a commit, pull request, or test reference when available.

- [ ] Deliver the admin portal, account and role controls, service categories, and administrative data views.
- [ ] Review professional, certificate, and company verification submissions and record decisions.
- [ ] Process and decide disputes, including cases referred from support.
- [ ] Review warranty and rework cases, including direct requests from the customer portal.
- [ ] Handle fraud alerts, suspicious-activity investigations, trust scores, and enforcement decisions.
- [ ] Decide account suspensions and appeals and record the outcome.
- [ ] Provision support and oversight permissions, and audit authorised ticket access.
- [ ] Deliver platform analytics and display the agreed support aggregates in the admin overview.

## Handoffs

- Sundhoos and Ashfak provide verification submissions. Rasheeth sends direct customer warranty requests into the admin workflow.
- Humaidh handles support tickets, referrals, and user updates. Provide the authorised case status or decision that support can share.

[Agreed team workload](Docs/workload/Work%20Distribution.md)

## Humaidh Contribution Tracker

**Module:** Customer Support and Intelligent Recommendation Management

- [ ] Deliver the officer portal, ticket intake, queues, assignment, prioritisation, and ticket lifecycle.
- [ ] Implement ticket messaging, notifications, access checks, and audited admin oversight.
- [ ] Deliver the Help Centre, response templates, and support feedback.
- [ ] Implement referral intake and user updates for disputes, warranty and rework, verification, fraud, and suspensions. Include the dedicated form for appeals when sign-in is blocked.
- [ ] Deliver response-time tracking and support analytics, and provide agreed aggregates for the admin overview.
- [ ] Deliver simplified professional recommendations (REC-06) for customer search.
- [ ] Deliver vacancy-to-professional and candidate matching (REC-07).
- [ ] Deliver skill-gap analysis (REC-10).
- [ ] Deliver training recommendations (REC-11) and the resource catalogue.
- [ ] Verify that support workflows operate with recommendations disabled.

Handoffs: Rasheeth, Sundhoos, and Ashfak integrate support and recommendation results into their portals. Sundhoos supplies recorded skills, and Ashfak supplies vacancy requirements. Send case referrals to Zaara and use the approved status and outcomes when updating users. Zaara grants support and oversight permissions.

## Development

- [Web and Android setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#web-and-android)
- [Skillora 03 designs and prototypes](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/README.md)

## Frontend structure

The proposed `frontend/` directory uses npm workspaces. Web and Android each have their own JSX screens. Both import platform-independent JavaScript from `@skillora/shared`.

```text
frontend/
├── package.json                  Workspace definitions and scripts
├── package-lock.json             One dependency lockfile
├── web/src/                      React + JSX with Vite
│   ├── features/                 support, administration, company, auth
│   ├── components/               Reusable Web controls
│   ├── layouts/                  Workspace shell and sidebar
│   ├── routes/                   Browser routes
│   └── App.jsx
├── android/src/                  React Native + JSX with Expo
│   ├── features/                 customer, professional, company, support, auth
│   ├── components/               Reusable native controls
│   ├── layouts/                  Screen containers
│   ├── navigation/               Stacks, tabs and sheets
│   └── App.jsx
└── shared/src/
    ├── api/                      Request functions grouped by feature
    ├── contracts/                Data shapes and schemas
    ├── hooks/                    Shared React hooks
    ├── validation/               Form rules
    ├── constants/                Status labels and options
    ├── theme/                    Customer and Work tokens in light and dark
    └── utils/                    Date, time and currency formatting
```

### Humaidh's support and recommendation work

- Build the officer inbox, ticket thread, referral drawer, Help Centre, templates and reports in `web/src/features/support/`. Keep the assigned conversation visible while the referral drawer is open.
- Keep the Android requester screens in `android/src/features/support/`. Customer, professional and company screens can open the same ticket form and conversation with their own context.
- Put ticket and recommendation calls, schemas and hooks under the corresponding `support/` and `recommendations/` folders in `shared/src/api/`, `contracts/` and `hooks/`. Keep the officer queue and each requester's tickets in separate cache entries.

For example, expose `useTickets({ scope })` through `@skillora/shared/hooks`. Web can render queue results in `TicketTable.jsx` while Android renders the requester's own tickets in `TicketList.jsx`. Share the data and loading states. Each platform controls its layout.

### Sharing components with teammates

1. Start in the feature's `components/` folder. Move a control into the platform's `src/components/` when a second feature needs it.
2. Use matching props for equivalent controls. For example, both apps can use `<Button title="Save" onPress={onSave} />`. Web wraps an HTML button and Android wraps `Pressable`. Both read colors and spacing from `@skillora/shared/theme`.
3. Export common hooks, contracts and utilities from the shared package. Keep browser and native imports inside their respective apps. Each app supplies its own configuration.
4. Document new props and states with a usage example. Test affected screens and submit reusable changes in a focused pull request. After merge, teammates can sync their branches and import the component. Keep personal tracker edits out of shared code pull requests.
