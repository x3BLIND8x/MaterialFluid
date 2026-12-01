# Material layout

All 55 current catalogue components use the shared Medium default. Removed standalone components stay removed; grouped features use their parent component's layout.

Material 3 typography and interaction sizes apply across treatments. MaterialFluid keeps its bundled fonts, paired colors, flat rounded surfaces and authored motion. Custom components use the nearest Material interaction and typography roles rather than claiming an official Material specification.

| Family | Components | Layout roles |
| --- | --- | --- |
| Actions | Button, IconButton, ButtonGroup, ToggleGroup, SplitButton, FAB, FABMenu, Chips | Consistent action labels and interaction targets across filled, tonal, outlined, ghost, danger and selection states; retained FAB sizes and chip layouts |
| Inputs | Menu, Checkbox, RadioGroup, Switch, TextField, Select, SearchField, DatePicker, TimePicker, Slider, Combobox, MultiSelect, OTPInput, FileInput | 56px Medium text fields, 16/24 input text, 12/16 field support, 48px action targets, compact selection marks within reserved touch space; retained OTP, calendar and upload geometry |
| Navigation | Breadcrumb, NavigationBar, NavigationDrawer, NavigationRail, Pagination, Tabs, Toolbar, TopAppBar, Stepper, Tree, TableOfContents | Material label/body roles, 48px navigation actions, 56px drawer destinations, retained 64px toolbars/app bars and expressive rail/bar geometry |
| Containers | Accordion, Avatar, BottomSheet, Card, Carousel, CodeBlock, Dialog, Divider, List, SideSheet, Table, CardGroup, Drawer | 16/24 content and 14/20 supporting roles; 24/32 dialog headlines; 56/72/88px list anatomy; 56px table rows; shared action sizing and logical spacing |
| Feedback | Alert, Badge, Loading, Progress, Snackbar, Toast, Tooltip, Skeleton, AnimatedIcon | Full-size actions, semantic status colors, readable content, correctly sized badge/tooltip text, retained loading/progress/icon motion and placeholder geometry |

Notification stacks show at most three items by default and also respect their viewport height budget. Configure a provider with `notificationOptions={{ maxVisible: 3, maxHeight: 560 }}`, or patch the stack with `useNotifications().configureViewport(...)`. Hidden items remain accessible through the notification history. The Toast showcase adds another item on repeated Show clicks and exposes both limits.

Reference: [Material interaction targets](https://developer.android.com/develop/ui/compose/accessibility/api-defaults), [Material 3 type tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-sys-typescale.scss), [text-field tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-comp-outlined-text-field.scss), [switch tokens](https://github.com/material-components/material-web/blob/main/tokens/versions/v0_192/_md-comp-switch.scss).
