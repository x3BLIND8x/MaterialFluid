# Component API

The showcase menu includes the standalone components. Each page has Configuration (Example Presets, Appearance, Content and Behavior) and Documentation with synchronized React and Web Component examples. Source types define the exact API.

Grouped features stay on their parent page. The following redundant exports and standalone showcase routes were removed:

| Previous export   | Current API                                              |
| ----------------- | -------------------------------------------------------- |
| `Toggle`          | `Button` or `IconButton` with `toggle`                   |
| `Textarea`        | `TextField multiline`                                    |
| `PasswordField`   | `TextField type="password"`                              |
| `NumberField`     | `TextField type="number"`                                |
| `Calendar`        | `DatePicker` calendar modes                              |
| `DateRangePicker` | `DatePicker selectionMode="range"`                       |
| `Spinner`         | `Loading` (the shared `LoadingIndicator` implementation) |

Extended FAB, avatar groups, the loading indicator and notification history remain available within FAB, Avatar, Loading and Toast. Their implementation APIs remain available for those examples and compositions.

Standalone pages cover Combobox, MultiSelect, OTPInput, FileInput, CardGroup, Skeleton, Stepper, Tree, TableOfContents, Drawer and Icons (`AnimatedIcon`).

React refs retain their native DOM elements. Combobox submits its selected value, MultiSelect submits repeated named values, and OTPInput submits one code; native form reset restores initial values. FileInput stays local unless an `onUpload` callback is supplied.

Optional Web adapters are registered from `materialfluid/elements` with the matching `defineMaterialFluid…` function. Set typed `props` and text `content`, then await `updateComplete`. `configure` quietly patches props; `element` exposes the native ref; `focus`, `on`/`off` and `destroy` provide interaction and cleanup. User selection emits `change` with `detail.value`; overlays emit `openchange` with `detail.open`. FileInput retains its native change event and `element.files`. Providers supply inherited theme tokens, locale and direction.

FormField, Link and EmptyState are internal helpers, with no standalone pages, root exports or Web adapters. Use native anchors and project-specific empty layouts; exported form controls retain their shared label and validation structure.

Material layout and notification-stack configuration are described in [Material layout](MATERIAL_DESIGN.md). The shared provider accepts `notificationOptions={{ position: "bottom-right", maxVisible: 3, maxHeight: 560 }}`; `useNotifications().configureViewport(options)` updates the position and limits at runtime. Positions include top and bottom with left, center, or right alignment. Read actions belong to the application. Tight height budgets show the history action rather than squeezing an unreadable card.
