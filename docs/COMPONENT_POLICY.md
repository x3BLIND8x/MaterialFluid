# Component core policy

## Shared

Sizes come from componentSizePolicy; source types define APIs. Add variants only for distinct use cases at the shared boundary. No Elevated, Square, Minimal motion, Advanced panels, public motion/ripple timing controls or independent Button icon sizing. Preserve native forms/reset, controlled/uncontrolled state, quiet setters, naming, keyboard access and reduced motion. Reference additions inspect source/API/usage while keeping MaterialFluid identity. Both framework recipes follow configuration.

## Actions and selection

- Button/IconButton: Filled, Tonal, Outlined, Ghost/Text and Danger. Ordinary toggles use Tonal/Outlined/Ghost off and Primary on. emphasize is a boolean toggle behavior keeping Primary in both states, including Filled toggles; never an appearance variant. Danger is an ordinary action. Nullable selectedIcon uses outlined/filled artwork; separate artwork crossfades. selectedLabel names the selected action. Progress inherits the appearance icon slot/size. Selected width growth is optional.
- ButtonGroup: standard/connected; action/single/multi; required selection, density, orientation/alignment, equal widths and selected-only labels. Emphasis/growth are per item. Standard widths stay fixed unless configured. Connected inner corners soften on hover and match the outer radius on selection or press using shared motion. Retain arbitrary-child compatibility.
- ToggleGroup: repeat activation keeps required selections and clears optional selections with a fade. Vertical items have equal full width and configurable alignment. Pill/text transitions stay smooth.
- FAB uses Primary and becomes Tonal when active; FAB Menu uses chip-like action lists, not ordinary menus. Preserve toggle resizing and available list height.
- Chips resize smoothly as icons/labels change; avatars match size. Use pointer-driven reorder, working scrolling/alignment and a small connected gap.
- Checkbox: only the control activates. Checked required/error states keep appropriate ink. Once revealed, the tick stays visible through spring settling. Parent/child groups optionally collapse; align controls and put the hierarchy line below the collapse icon, or indent children when not collapsible.
- RadioGroup: only the control activates; labels are passive. Preserve directional keyboard navigation, disabled skipping, native forms and one change notification.
- Slider: continuous mode has no ticks. Discrete tick density follows available width; hide endpoint/center ticks and ticks under icons. Preserve the handle gap near zero, stop motion at min/max, and avoid static endpoint dots or centered settling flashes.

## Fields and dates

Fields use shared outlined styling and passive labels. Multiline belongs to TextField. Email/website/phone presets validate; phone country selection is a searchable flag-and-code input. Keep calling codes separate from the nationally formatted number. Verify country-specific number patterns and lengths, show overlength errors immediately and other validation errors on blur/submit, and omit the phone character counter. Numeric TextFields and NumberField share digit reels, wheel/keyboard stepping and stacked up/down controls with accelerating press-and-hold. Preserve native numeric values, decimals, bounds, editing and reset. Search uses shared menus/motion and one clear action.

Readonly date/time text is selectable/copyable with no expand icon. Numeric DatePicker main fields allow masked digits; named-month formats are readonly. Default display: YYYY/MM/DD; canonical values: Gregorian ISO. Literals are not editable; segment clicks select sections, blank-space clicks target the first empty slot. Preserve native drag/multiple clicks; reject typed separators.

DatePicker supports single/range/multiple. A first range click selects one day; clicking its end again clears it; earlier dates restart it. Docked commits immediately; modal/fullscreen wait for confirmation. Unselected adjacent-month dates stay grey; selected dates use normal selected colors: first click only navigates, another selects. Range bands meet at cell edges, span trailing columns and fade at outer ends. Locale controls translations/numerals independently of calendar system; Persian weeks start Saturday. Paginate months using only the weeks needed to include the last day; virtualize the single-column year wheel. Optional date shortcuts are individually enabled. Multi-date button labels share common month/year, show up to three dates (two when only the year is shared), then replace the whole label with “X dates selected”. No modal typing; fullscreen may allow it. Support field/button triggers and optional open-on-field-click.

TimePicker fields share DatePicker numeric-mask editing, with --:-- or --:--:--, segment selection, paste, keyboard navigation and localized digits. Commit on blur/Enter; submit canonical 24-hour values. The field icon or Alt+Down opens the popup. TimePicker dialogs show vertical AM/PM only in 12-hour mode, matching the outlined time controls in height. The selected clock indicator sits above numerals.

## Other components

Reuse shared menus, overlays, selection and motion. Preserve public APIs, lifecycle cleanup, native forms, focus restoration and optional collection virtualization. Toast/snackbar queues retain semantic status and floating-surface roles. Component source and Documentation hold detailed contracts.

Menu: Baseline only; compact rows and one shared surface. The complete menu pops from the trigger anchor, with no height unfolding or item stagger. Items use shared Button press/ripple; hover changes background without changing radius. Preserve checkbox/radio items, groups, shortcuts, supporting text, submenus and optional modal behavior.

Select, Combobox, MultiSelect and Search use the shared Menu listing and Button rows. Menu owns floating-popup positioning, presence and dismissal. Popup launchers share MenuPlacementProps: autoFlip enables automatic placement (default true), and layer="top" enables the browser top layer. Forward both to Menu, including submenus; do not duplicate positioning logic. Search embeds the listing in its resident docked/fullscreen surface, retaining filtering, vertical docked motion and fullscreen fade.
