// Components
export { Button } from "./components/Button";
export type { ButtonProps } from "./components/Button";
// `Button` is the canonical name; `Action` is the original name, kept as a
// deprecated alias for backward compatibility (removed in a future major).
/** @deprecated Renamed to Button — use Button. */
export { Action } from "./components/Button";
/** @deprecated Renamed to ButtonProps — use ButtonProps. */
export type { ActionProps } from "./components/Button";

export {
  AccordionPanel,
  AccordionPanelSection,
  AccordionPanelTrigger,
  AccordionPanelContent,
  useAccordionPanel,
  useAccordionSection,
} from "./components/AccordionPanel";
export type {
  AccordionPanelProps,
  AccordionPanelSectionProps,
  AccordionPanelTriggerProps,
  AccordionPanelContentProps,
  AccordionOrientation,
  SectionRenderable,
  SectionRenderState,
} from "./components/AccordionPanel";

export {
  Field,
  Input,
  Textarea,
  Select,
  Checkbox,
  CheckboxGroup,
  RadioGroup,
  Switch,
  Slider,
  NumberField,
  MultiSwitch,
  DatePicker,
  Form,
  FormProvider,
  DisplayValue,
  useFieldMode,
  FieldModeContext,
} from "./components/inputs";
export type {
  InputBaseProps,
  InputOption,
  InputOptionGroup,
  OptionDir,
  AffixPosition,
  InputAffixProps,
  FieldProps,
  InputProps,
  TextareaProps,
  SelectProps,
  CheckboxProps,
  CheckboxGroupProps,
  RadioGroupProps,
  SwitchProps,
  SliderProps,
  NumberFieldProps,
  NumberFieldMessages,
  MultiSwitchProps,
  MultiSwitchOption,
  MultiSwitchOptionAttributes,
  DatePickerProps,
  FieldMode,
  FormProps,
  FormProviderProps,
  DisplayValueProps,
  FieldModeContextValue,
} from "./components/inputs";

export { Carousel, useCarousel } from "./components/Carousel";
export type {
  CarouselProps,
  CarouselSlideProps,
  CarouselControlsProps,
  CarouselStepsProps,
  CarouselPanelsProps,
  CarouselContextValue,
  CarouselVariant,
  CarouselLabels,
} from "./components/Carousel";

export { ColorPicker } from "./components/ColorPicker";
export type { ColorPickerProps } from "./components/ColorPicker";

export { Emoji } from "./components/Emoji";
export type { EmojiProps } from "./components/Emoji";

export { EmojiSelect } from "./components/EmojiSelect";
export type { EmojiSelectProps } from "./components/EmojiSelect";

export { ContentReaction, DEFAULT_CONTENT_REACTIONS, toggleReaction } from "./components/ContentReaction";
export type {
  ContentReactionProps,
  ContentReactionItem,
  ContentReactionMode,
  ContentReactionChangeMeta,
  ContentReactionLabels,
  ContentReactionTriggerState,
} from "./components/ContentReaction";

export { Table } from "./components/Table";
export type {
  TableProps,
  TableHeadProps,
  TableBodyProps,
  TableFootProps,
  TableRowProps,
  TableCellProps,
  TableColumnProps,
  TablePaginationProps,
  TableSearchProps,
  TableTrayProps,
  TableRowTrayProps,
} from "./components/Table";

// Phase 2: Static Display Components
export { Portal, PortalContainerContext } from "./components/Portal";
export type { PortalProps } from "./components/Portal";

// Full screen: one primitive for every surface that can take over the viewport
// (Editor today; DeckEditor and SheetWorkbook adopt the same hook).
export {
  FullScreen,
  FullScreenToggle,
  FullScreenContext,
  FullScreenProvider,
  useFullScreen,
  useFullScreenContext,
} from "./components/FullScreen";
export type {
  FullScreenProps,
  FullScreenToggleProps,
  FullScreenProviderProps,
  FullScreenMode,
  FullScreenLayer,
  UseFullScreenOptions,
  UseFullScreenResult,
  FullScreenTargetProps,
  FullScreenToggleButtonProps,
} from "./components/FullScreen";

export { Heading } from "./components/Heading";
export type { HeadingProps } from "./components/Heading";

export { Text } from "./components/Text";
export type { TextProps } from "./components/Text";

export { Separator } from "./components/Separator";
export type { SeparatorProps } from "./components/Separator";

export { Badge } from "./components/Badge";
export type { BadgeProps } from "./components/Badge";

export { Icon, registerIcons, registerIconSet, registerIconAddendum, configureIcons } from "./components/Icon";
export type { IconProps, IconSet } from "./components/Icon";

export { Avatar } from "./components/Avatar";
export type { AvatarProps } from "./components/Avatar";

export { Skeleton } from "./components/Skeleton";
export type { SkeletonProps } from "./components/Skeleton";

export { Progress } from "./components/Progress";
export type { ProgressProps } from "./components/Progress";

export { Brand, BrandMark } from "./components/Brand";
export type { BrandProps, BrandMarkProps } from "./components/Brand";
export { Eyebrow } from "./components/Eyebrow";
export type { EyebrowProps } from "./components/Eyebrow";
export { Container } from "./components/Container";
export type { ContainerProps } from "./components/Container";
export { Section } from "./components/Section";
export type { SectionProps } from "./components/Section";
export { Grid } from "./components/Grid";
export type { GridProps } from "./components/Grid";
export { ResizablePanels } from "./components/ResizablePanels";
export type { ResizablePanelsProps, ResizablePanelsOrientation } from "./components/ResizablePanels";
export { ReorderableGrid, moveItem } from "./components/ReorderableGrid";
export type {
  ReorderableGridProps,
  ReorderableGridItem,
  ReorderableGridItemState,
  ReorderableGridLabels,
  ReorderableGridAnnouncementContext,
  MoveItemOptions,
} from "./components/ReorderableGrid";
export { StatList } from "./components/StatList";
export type { StatListProps, StatListItem } from "./components/StatList";
export { Kbd } from "./components/Kbd";
export type { KbdProps } from "./components/Kbd";
export { SkipLink } from "./components/SkipLink";
export type { SkipLinkProps } from "./components/SkipLink";

export { NotificationBell, DEFAULT_NOTIFICATION_BELL_LABELS } from "./components/NotificationBell";
export type { NotificationBellProps, NotificationBellLabels } from "./components/NotificationBell";
export {
  NotificationInbox,
  DEFAULT_NOTIFICATION_INBOX_LABELS,
  formatRelativeTime,
} from "./components/NotificationInbox";
export type {
  NotificationInboxProps,
  NotificationInboxLabels,
  NotificationItem,
  RelativeTimeOptions,
  TimeInput,
} from "./components/NotificationInbox";

export { HotkeyCapture, formatHotkey, parseHotkey, comboFromEvent } from "./components/HotkeyCapture";
export type {
  HotkeyCaptureProps,
  HotkeyCaptureLabels,
  HotkeyCombo,
  HotkeyModifier,
} from "./components/HotkeyCapture";
export { IndexList } from "./components/IndexList";
export type { IndexListProps, IndexListItem } from "./components/IndexList";
export { VirtualList } from "./components/VirtualList";
export type { VirtualListProps, VirtualListRow } from "./components/VirtualList";
export { ActivityLight } from "./components/ActivityLight";
export type { ActivityLightProps, ActivityLevel, ActivityDirection } from "./components/ActivityLight";
export { QrCode } from "./components/QrCode";
export type { QrCodeProps, QrErrorCorrection, QrMode } from "./components/QrCode";
// The encoder is exported alongside the component: a consumer that needs the
// modules rather than an SVG (a canvas, a PDF, a printer, a terminal) would
// otherwise have to add a dependency to get what is already here.
export { encodeQr, selectMode } from "./components/QrCode";
export type { EncodeOptions, QrSymbol } from "./components/QrCode";
export { QrCodePanel, qrCodePng, qrCodeSvg } from "./components/QrCode";
export type {
  QrCodeAction,
  QrCodeActionEvent,
  QrCodeActionOutcome,
  QrCodeFileOptions,
  QrCodePanelLabels,
  QrCodePanelProps,
  QrCodePngOptions,
  QrCodeSvgOptions,
} from "./components/QrCode";
export { PullQuote } from "./components/PullQuote";
export type { PullQuoteProps } from "./components/PullQuote";
export { Stat, StatBand } from "./components/Stat";
export type { StatProps, StatBandProps } from "./components/Stat";

export { Profile } from "./components/Profile";
export type { ProfileProps } from "./components/Profile";

export { Card } from "./components/Card";
export type {
  CardProps,
  CardHeaderProps,
  CardBodyProps,
  CardFooterProps,
  CardMediaProps,
  CardBleedProps,
  CardSectionProps,
  CardSize,
  CardPadding,
  CardSections,
  CardBleedEdges,
} from "./components/Card";

export { Callout } from "./components/Callout";
export type { CalloutProps } from "./components/Callout";

export { FauxClient } from "./components/FauxClient";
export type { FauxClientProps } from "./components/FauxClient";

export { StickyNote } from "./components/StickyNote";
export type { StickyNoteProps, StickyNoteColor } from "./components/StickyNote";

export { Timeline } from "./components/Timeline";
export type { TimelineProps, TimelineItemProps, TimelineBlockProps, TimelineEvent, TimelineVariant, TimelineOrientation } from "./components/Timeline";

export { Stepper } from "./components/Stepper";
export type { StepperProps, StepperStep, StepperStepProps, StepperStepState, StepperOrientation } from "./components/Stepper";

export { SetupWizard } from "./components/SetupWizard";
export type {
  SetupWizardProps,
  SetupWizardStep,
  SetupWizardValue,
  SetupWizardActor,
  SetupWizardCopyEntry,
  SetupWizardVerifyResult,
  SetupWizardLabels,
} from "./components/SetupWizard";

export { TimeGrid } from "./components/TimeGrid";
export type { TimeGridProps, TimeGridTone, TimeGridCell, TimeGridStateDef, TimeGridMarkDef, TimeGridCoord, TimeGridSelection, TimeGridSelectionShape, TimeGridDisabledRange, TimeGridBlockedCell } from "./components/TimeGrid";

export { Marquee } from "./components/Marquee";
export type { MarqueeProps, MarqueeDirection } from "./components/Marquee";

// Phase 3: Overlay & Floating Components
export { Tooltip } from "./components/Tooltip";
export type { TooltipProps } from "./components/Tooltip";

export { Popover, usePopover } from "./components/Popover";
export type {
  PopoverProps,
  PopoverTriggerProps,
  PopoverAnchorProps,
  PopoverContentProps,
  PopoverContextValue,
} from "./components/Popover";

export { Dropdown, useDropdown } from "./components/Dropdown";
export type {
  DropdownProps,
  DropdownTriggerProps,
  DropdownItemsProps,
  DropdownItemProps,
  DropdownSeparatorProps,
  DropdownContextValue,
} from "./components/Dropdown";

export { ContextMenu, useContextMenu } from "./components/ContextMenu";
export type {
  ContextMenuProps,
  ContextMenuTriggerProps,
  ContextMenuContentProps,
  ContextMenuItemProps,
  ContextMenuSeparatorProps,
  ContextMenuContextValue,
} from "./components/ContextMenu";

export { Modal, useModal } from "./components/Modal";
export type {
  ModalProps,
  ModalHeaderProps,
  ModalBodyProps,
  ModalFooterProps,
  ModalContextValue,
} from "./components/Modal";

export { Drawer, useDrawer } from "./components/Drawer";
export type {
  DrawerProps,
  DrawerHeaderProps,
  DrawerBodyProps,
  DrawerFooterProps,
  DrawerContainerProps,
  DrawerContextValue,
  DrawerSide,
  DrawerSize,
  DrawerAttach,
} from "./components/Drawer";

export { Toast, useToast } from "./components/Toast";
export type {
  ToastAction,
  ToastData,
  ToastVariant,
  ToastPosition,
  ToastProviderProps,
  ToastContextValue,
  ToastStackProps,
} from "./components/Toast";

export { Command, useCommand } from "./components/Command";
export type {
  CommandProps,
  CommandInputProps,
  CommandListProps,
  CommandItemProps,
  CommandGroupProps,
  CommandEmptyProps,
  CommandContextValue,
} from "./components/Command";

// Phase 4: Navigation & Layout Components
export { Tabs, useTabs } from "./components/Tabs";
export type {
  TabsProps,
  TabsListProps,
  TabsTabProps,
  TabsPanelsProps,
  TabsPanelProps,
  TabsVariant,
  TabsContextValue,
} from "./components/Tabs";

export { Accordion, useAccordion } from "./components/Accordion";
export type {
  AccordionProps,
  AccordionSingleProps,
  AccordionMultipleProps,
  AccordionItemProps,
  AccordionTriggerProps,
  AccordionContentProps,
  AccordionContextValue,
} from "./components/Accordion";

export { Breadcrumbs } from "./components/Breadcrumbs";
export type {
  BreadcrumbsProps,
  BreadcrumbsItemProps,
} from "./components/Breadcrumbs";

export { Navbar, useNavbar } from "./components/Navbar";
export type {
  NavbarProps,
  NavbarBrandProps,
  NavbarItemsProps,
  NavbarItemProps,
  NavbarToggleProps,
  NavbarContextValue,
} from "./components/Navbar";

export { Pagination } from "./components/Pagination";
export type { PaginationProps } from "./components/Pagination";

// Phase 5: Advanced Input Components
export { Autocomplete } from "./components/Autocomplete";
export type {
  AutocompleteProps,
  AutocompleteOption,
} from "./components/Autocomplete";

export { Pillbox } from "./components/Pillbox";
export type { PillboxProps, PillboxLabels } from "./components/Pillbox";

export { OtpInput } from "./components/OtpInput";
export type { OtpInputProps, OtpInputLabels } from "./components/OtpInput";

export { PhoneInput, parsePhone, PHONE_COUNTRIES } from "./components/PhoneInput";
export type {
  PhoneInputProps,
  PhoneInputDetail,
  PhoneInputMessages,
  PhoneInputReason,
  PhoneCountry,
  PhoneParse,
  ParsePhoneOptions,
} from "./components/PhoneInput";

export { FileUpload, useFileUpload } from "./components/FileUpload";
export type {
  FileUploadProps,
  FileUploadDropzoneProps,
  FileUploadListProps,
  FileUploadContextValue,
  FileRejection,
  FileRejectionReason,
} from "./components/FileUpload";

export { TimePicker } from "./components/TimePicker";
export type { TimePickerProps } from "./components/TimePicker";

export { Calendar } from "./components/Calendar";
export type {
  CalendarProps,
  CalendarMode,
  DateRange,
  CalendarDayContext,
} from "./components/Calendar";

// Phase 6: Rich Content Components
export { Composer, pasteMarker } from "./components/Composer";
export type {
  ComposerProps,
  ComposerLabels,
  PastePillLabels,
  ComposerPasteClassNames,
  ComposerPastePreview,
  ComposerSubmitExtras,
  SubmitRejection,
  SubmitResult,
  HeldImage,
  HeldPaste,
} from "./components/Composer";

export { Chart } from "./components/Chart";
export type {
  ChartValue,
  ChartValueLabels,
  ChartValueLabelProps,
  ChartBarProps,
  ChartBarData,
  ChartDonutProps,
  ChartDonutData,
  ChartSeries,
  ChartCommonProps,
  ChartLineProps,
  ChartAreaProps,
  ChartPieData,
  ChartPieProps,
  ChartSparklineProps,
  ChartHorizontalBarProps,
  ChartStackedBarProps,
  ChartXLabelProps,
  ChartXLabelInterval,
  ChartXTickFormat,
} from "./components/Chart";

export { Editor, useEditor, editorTokenHtml } from "./components/Editor";
export type {
  EditorProps,
  EditorToolbarProps,
  EditorContentProps,
  EditorSourceToggleProps,
  EditorFullScreenToggleProps,
  EditorAction,
  EditorContextValue,
  EditorToken,
} from "./components/Editor";

export { CodeView } from "./components/CodeView";
export type { CodeViewProps } from "./components/CodeView";
export { CodeBlock } from "./components/CodeBlock";
export type { CodeBlockProps, CodeBlockCopyLabels, CodeBlockCopyEvent, CodeLanguage, CodeBlockLabels } from "./components/CodeBlock";

export { ContentRenderer, CHAT_CONTENT_POLICY, registerExtension, registerExtensions } from "./components/ContentRenderer";
export type {
  ContentRendererProps,
  ContentCopyKind,
  ContentCopyEvent,
  ContentClipboardPayload,
  ContentClipboardWriter,
  ContentFenceProps,
  ContentFenceRenderer,
  RenderExtension,
  RenderExtensionProps,
} from "./components/ContentRenderer";

export { Menu, useMenu } from "./components/Menu";
export type {
  MenuProps,
  MenuItemProps,
  MenuSubmenuProps,
  MenuGroupProps,
  MenuOrientation,
  MenuContextValue,
} from "./components/Menu";

export { Sidebar, useSidebar } from "./components/Sidebar";
export type {
  SidebarProps,
  SidebarItemProps,
  SidebarGroupProps,
  SidebarSubmenuProps,
  SidebarToggleProps,
  SidebarCollapseMode,
  SidebarContextValue,
  SidebarDotColor,
} from "./components/Sidebar";

export { MobileMenu, useMobileMenu } from "./components/MobileMenu";
export type {
  MobileMenuFlyoutProps,
  MobileMenuBottomBarProps,
  MobileMenuItemProps,
  MobileMenuVariant,
  MobileMenuSide,
  MobileMenuContextValue,
} from "./components/MobileMenu";

export { Kanban, useKanban } from "./components/Kanban";
export type {
  KanbanColumnHandleProps,
  KanbanCardMoveHandler,
  KanbanColumnMoveHandler,
} from "./components/Kanban";
export type {
  KanbanProps,
  KanbanColumnProps,
  KanbanCardProps,
  KanbanContextValue,
} from "./components/Kanban";

// Spatial components (Canvas, Diagram) moved to companion packages in v3.0.0:
//   - Canvas  → @particle-academy/fancy-3d/canvas
//   - Diagram → @particle-academy/fancy-echarts (plus DataDiagram, Flowchart,
//     Mindmap, OrgChart presets)

export { TreeNav, useTreeNav } from "./components/TreeNav";
export type {
  TreeNavProps,
  TreeNodeData,
  TreeNodeProps,
  TreeNavContextValue,
  DropPosition,
} from "./components/TreeNav";

export { FileBrowser, FileBrowserNewFolder, useFileBrowser, validateFolderName } from "./components/FileBrowser";
export type {
  FileEntry,
  FileKind,
  FileSnapshotNode,
  FileBrowserProvider,
  FileSelectMode,
  FileSort,
  FileSortField,
  FileSortDirection,
  FileLoadStatus,
  FileBrowserProps,
  FileBrowserRow,
  FileBrowserContextValue,
  FileBrowserPathBarProps,
  FileBrowserToolbarProps,
  FileBrowserTreeProps,
  FileBrowserNodeProps,
} from "./components/FileBrowser";

// Utilities
export { cn } from "./utils/cn";
export { sanitizeHtml, sanitizeHref } from "./utils/sanitize";
export type { SanitizeHtmlOptions } from "./utils/sanitize";
export { renderMarkdown, MarkdownLimitError, DEFAULT_MARKDOWN_MAX_DEPTH } from "./utils/markdown";
export type { MarkdownLimits } from "./utils/markdown";
export { resolveMediaType } from "./utils/media-type";
export type { MediaKind, ResolveMediaTypeInput } from "./utils/media-type";
export { detectPlatform, modifierKeyLabel, browserPlatformHints } from "./utils/platform";
export type { FancyPlatform, PlatformHints } from "./utils/platform";
export type { Size, Color, Variant, ButtonColor, Placement } from "./utils/types";
/** @deprecated Renamed to ButtonColor — use ButtonColor. */
export type { ActionColor } from "./utils/types";

// Hooks
export {
  useControllableState,
  useOutsideClick,
  useEscapeKey,
  useEscapeLayer,
  EscapeLayerContext,
  useFocusTrap,
  useFloatingPosition,
  useAnimation,
  useId,
  usePanZoom,
  useNodeRegistry,
} from "./hooks";
export type { NodeRect, EscapeScope } from "./hooks";

// Data
export {
  EMOJI_DATA,
  EMOJI_ENTRIES,
  EMOJI_CATEGORY_ORDER,
  resolve,
  search,
  find,
  skinTones,
  hasSkinTones,
  applyTone,
  SKIN_TONES,
} from "./data";
export type { EmojiEntry, EmojiCategory, EmojiCategoryKey, EmojiFlatEntry, SkinTone } from "./data";

// Human+ primitives (promoted from /dreaming, 2026-05-12)
export { ReasonTag } from "./components/ReasonTag";
export type { ReasonTagProps, ReasonTagSource, ReasonTagTheme } from "./components/ReasonTag";

export { MoodMeter } from "./components/MoodMeter";
export type { MoodMeterProps } from "./components/MoodMeter";

export { PromptInput, promptFileToDataUrl, promptDataUrlToFile } from "./components/PromptInput";
export type {
  PromptInputProps,
  PromptInputLabels,
  PromptSubmitKey,
  PromptCmd,
  PromptMention,
  PromptTrigger,
  PromptTriggerItem,
  PromptAttachment,
  PromptDraft,
  PromptDraftFile,
  PromptDraftPill,
  PromptInputHandle,
  PromptSetDraftOptions,
  PromptFocusOptions,
} from "./components/PromptInput";

export { ChatDrawer } from "./components/ChatDrawer";
export type { ChatDrawerProps, ChatDrawerTab } from "./components/ChatDrawer";

export { ChatThread, ChatMessage } from "./components/ChatThread";
export type {
  ChatThreadProps,
  ChatThreadHandle,
  ChatThreadActivity,
  ChatThreadActionContext,
  ChatThreadLabels,
  ChatThreadClassNames,
  ChatMessageProps,
  ChatMessageDisplayProps,
  ChatMessageClassNames,
  ChatMessageData,
  ChatMessageStatus,
  ChatMessageVisibility,
  ChatRole,
  ChatAuthor,
  ChatAttachment,
  ChatProposal,
  ChatAction,
  ChatContentOptions,
} from "./components/ChatThread";

export {
  InputTag,
  textareaAdapter,
  inputAdapter,
  contentEditableAdapter,
  controlledAdapter,
} from "./components/InputTag";
export type {
  InputTagProps,
  InputTagAdapter,
  InputTagAdapterState,
  InputTagTrigger,
  InputTagTriggers,
  ControlledAdapterHandle,
} from "./components/InputTag";

export { MagicWand } from "./components/MagicWand";
export type { MagicWandProps, MagicWandAction, MagicWandSelection, MagicWandAppearance, MagicWandTarget, MagicWandTargetAdapter, MagicWandRect } from "./components/MagicWand";

// Media viewers — standalone image / video / audio / PDF viewers, plus a
// type-resolving <MediaViewer> that picks the right one from a mime/src.
export { MediaViewer } from "./components/MediaViewer";
export type { MediaViewerProps } from "./components/MediaViewer";

export { ImagePill } from "./components/ImagePill";
export type { ImagePillProps, ImagePillLabels, ImagePillThumbnailState } from "./components/ImagePill";
export { ImageViewer } from "./components/ImageViewer";
export type { ImageViewerProps, ImageViewerViewport } from "./components/ImageViewer";

export { VideoViewer } from "./components/VideoViewer";
export type { VideoViewerProps } from "./components/VideoViewer";

export { AudioViewer } from "./components/AudioViewer";
export type { AudioViewerProps } from "./components/AudioViewer";

export { StreamingAudio, guessStationKind, isPlayableSrc } from "./components/StreamingAudio";
export type {
  StreamingAudioProps,
  StreamingAudioValue,
  StreamingAudioLabels,
  StreamingAudioLayout,
  StreamingAudioErrorKind,
  StreamingStation,
  StreamingStationKind,
} from "./components/StreamingAudio";

// Channels: a channel is a single track, a playlist, or a live stream from any
// service. One shared ChannelPlayerValue drives every part; the pure helpers
// are the moves the components (and an agent bridge) make. See docs/Channels.md.
export { ChannelPlayer } from "./components/ChannelPlayer";
export type { ChannelPlayerProps, ChannelPlayerLabels, ChannelPlayerErrorKind } from "./components/ChannelPlayer";
export { ChannelGuide } from "./components/ChannelGuide";
export type { ChannelGuideProps, ChannelGuideLabels } from "./components/ChannelGuide";
export { Playlist } from "./components/Playlist";
export type { PlaylistProps, PlaylistLabels } from "./components/Playlist";
export { MediaQueue } from "./components/MediaQueue";
export type { MediaQueueProps, MediaQueueLabels } from "./components/MediaQueue";
export { TrackItem } from "./components/TrackItem";
export type { TrackItemProps, TrackItemLabels } from "./components/TrackItem";
export { NowPlaying } from "./components/NowPlaying";
export type { NowPlayingProps, NowPlayingLabels } from "./components/NowPlaying";
export { LiveBadge } from "./components/LiveBadge";
export type { LiveBadgeProps, LiveBadgeLabels } from "./components/LiveBadge";
export { MediaEmbed } from "./components/MediaEmbed";
export type { MediaEmbedProps, MediaEmbedLabels } from "./components/MediaEmbed";
export {
  addTrack,
  applyQueueEdit,
  channelTracks,
  createChannelValue,
  currentTrack,
  cycleRepeat,
  findChannel,
  moveTrack,
  nextTrack,
  playOrder,
  previousTrack,
  reconcileValue,
  removeTrack,
  selectChannel,
  selectTrack,
  shuffleIds,
  toggleShuffle,
  trackEnded,
  upNext,
} from "./utils/media-channel";
export type {
  Channel,
  ChannelBase,
  ChannelKind,
  ChannelPlayerValue,
  EmbedSource,
  LiveChannel,
  LiveStatus,
  ChannelSource,
  MediaTrack,
  PendingQueueEdit,
  PlaylistChannel,
  RepeatMode,
  TrackChannel,
} from "./utils/media-channel";
export {
  getEmbedProvider,
  registerEmbedProvider,
  registerMediaAdapter,
  resolveMediaAdapter,
  sourceMedia,
  streamProtocol,
} from "./utils/media-sources";
export type { EmbedContext, EmbedProvider, MediaElementAdapter } from "./utils/media-sources";
export { formatMediaTime } from "./utils/format-media-time";

export { PdfViewer } from "./components/PdfViewer";
export type { PdfViewerProps, PdfPageSource, PdfViewerPolicy, PdfViewerWatermark, PdfPageErrorContext } from "./components/PdfViewer";

// JSON editing — a key/value surface over nested JSON, typed by a `keyMap`
// string. The helpers ship alongside the component because they are the seam an
// MCP bridge uses: `parseKeyMap` to validate a map before handing it over,
// `findJsonConflicts` to ask what is wrong, `applyJsonEdit` to replay the exact
// op a human (or another agent) performed.
//
// NOTE for whoever cuts the next release: this component has no
// `src/components/JsonEditor/index.ts` yet, and it needs one — but adding it
// makes `tests/subpath-exports.test.ts` require a matching `"./json-editor"`
// entry in package.json's `exports`. Add BOTH in the same change, or the
// component ships importable only through this barrel.
export { JsonEditor } from "./components/JsonEditor/JsonEditor";
export {
  parseKeyMap,
  resolveKeyRule,
  findJsonConflicts,
  inferType,
  typeMatches,
} from "./components/JsonEditor/JsonEditor.keymap";
export {
  applyJsonEdit,
  describeEdit,
  parsePath,
  pathToString,
  getAtPath,
} from "./components/JsonEditor/JsonEditor.paths";
export { JSON_FIELD_TYPES } from "./components/JsonEditor/JsonEditor.types";
export type {
  JsonEditorProps,
  JsonEditorEdit,
  JsonEditorPendingEdit,
  JsonEditorActivity,
  JsonEditorIssue,
  JsonEditorNode,
  JsonFieldType,
  JsonKeyRule,
  JsonKeyMapEntry,
  ParsedKeyMap,
  JsonValue,
  JsonObject,
  JsonArray,
  JsonPrimitive,
  JsonPath,
} from "./components/JsonEditor/JsonEditor.types";

export {
  initTheme,
  getThemePreference,
  setThemePreference,
  resolveTheme,
  subscribeTheme,
  THEME_STORAGE_KEY,
} from "./theme";
export type { ThemePreference, ResolvedTheme } from "./theme";
export { THEME_TOKENS, SHAPE_TOKENS, PRIMITIVE_SCALES, PRIMITIVE_SHADES, primitiveVariable } from "./theme-tokens";
export type { ThemeTokenRole, ShapeTokenRole, PrimitiveScale } from "./theme-tokens";
export { usePastePills, useInlinePaste, InlinePasteEditor, PastedFilesInput } from "./components/PastePills";
export type {
  UsePastePillsOptions,
  UsePastePillsResult,
  PasteEventLike,
  UseInlinePasteOptions,
  InlinePasteEditorHandle,
  PastedFilesInputProps,
  PastePreview,
  PasteClassNames,
} from "./components/PastePills";
export { useTheme } from "./hooks/use-theme";
export type { UseThemeResult } from "./hooks/use-theme";
