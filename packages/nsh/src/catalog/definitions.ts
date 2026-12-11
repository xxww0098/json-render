import { z } from "zod";

/**
 * Prop schemas for the ready-made Native Shell catalog.
 *
 * Names and props follow `@json-render/react-native`'s standard catalog so a
 * mobile spec can render here. Shadcn names that Native Shell can draw are
 * included with the same fields those specs use. Where the two catalogs share
 * a name, optional fields from both are accepted and the component reads
 * whichever the spec set.
 */

const validationChecks = z
  .array(
    z.object({
      type: z.string(),
      message: z.string(),
      args: z.record(z.string(), z.unknown()).optional(),
    }),
  )
  .nullable();

const validateOn = z.enum(["change", "blur", "submit"]).nullable();

export const nshComponentDefinitions = {
  Container: {
    props: z.object({
      padding: z.number().nullable(),
      paddingHorizontal: z.number().nullable(),
      paddingVertical: z.number().nullable(),
      margin: z.number().nullable(),
      backgroundColor: z.string().nullable(),
      borderRadius: z.number().nullable(),
      flex: z.number().nullable(),
    }),
    slots: ["default"],
    description:
      "Generic container. Use for grouping elements with padding, margin, and background color.",
    example: { padding: 16, backgroundColor: "#FFFFFF" },
  },
  Row: {
    props: z.object({
      gap: z.number().nullable(),
      alignItems: z
        .enum(["flex-start", "center", "flex-end", "stretch", "baseline"])
        .nullable(),
      justifyContent: z
        .enum([
          "flex-start",
          "center",
          "flex-end",
          "space-between",
          "space-around",
          "space-evenly",
        ])
        .nullable(),
      flexWrap: z.enum(["wrap", "nowrap"]).nullable(),
      padding: z.number().nullable(),
      flex: z.number().nullable(),
    }),
    slots: ["default"],
    description:
      "Horizontal flex layout. Use for placing elements side by side.",
    example: { gap: 12, alignItems: "center" },
  },
  Column: {
    props: z.object({
      gap: z.number().nullable(),
      alignItems: z
        .enum(["flex-start", "center", "flex-end", "stretch", "baseline"])
        .nullable(),
      justifyContent: z
        .enum([
          "flex-start",
          "center",
          "flex-end",
          "space-between",
          "space-around",
          "space-evenly",
        ])
        .nullable(),
      padding: z.number().nullable(),
      flex: z.number().nullable(),
    }),
    slots: ["default"],
    description:
      "Vertical flex layout. Use for stacking elements top to bottom.",
    example: { gap: 12, padding: 16 },
  },
  Stack: {
    props: z.object({
      direction: z.enum(["horizontal", "vertical"]).nullable(),
      gap: z.enum(["none", "sm", "md", "lg", "xl"]).nullable(),
      align: z.enum(["start", "center", "end", "stretch"]).nullable(),
      justify: z
        .enum(["start", "center", "end", "between", "around"])
        .nullable(),
    }),
    slots: ["default"],
    description:
      "Flex container. direction vertical stacks children; horizontal places them in a row.",
    example: { direction: "vertical", gap: "md" },
  },
  Grid: {
    props: z.object({
      columns: z.number().nullable(),
      gap: z.enum(["sm", "md", "lg", "xl"]).nullable(),
    }),
    slots: ["default"],
    description:
      "Wrapping grid. columns is how many equal cells fit on one row.",
    example: { columns: 2, gap: "md" },
  },
  ScrollContainer: {
    props: z.object({
      horizontal: z.boolean().nullable(),
      showsScrollIndicator: z.boolean().nullable(),
      padding: z.number().nullable(),
      backgroundColor: z.string().nullable(),
    }),
    slots: ["default"],
    description:
      "Scrollable container for content that may overflow the screen.",
  },
  SafeArea: {
    props: z.object({
      backgroundColor: z.string().nullable(),
    }),
    slots: ["default"],
    description:
      "Screen wrapper that keeps content clear of the notch, status bar, and home indicator.",
  },
  Spacer: {
    props: z.object({
      size: z.number().nullable(),
      flex: z.number().nullable(),
    }),
    slots: [],
    description:
      "Empty space. size is a fixed length; flex takes the leftover room.",
  },
  Pressable: {
    props: z.object({}),
    events: ["press", "longPress"],
    slots: ["default"],
    description:
      "Touchable wrapper. Bind on.press to run an action when the user presses it.",
  },
  Divider: {
    props: z.object({
      direction: z.enum(["horizontal", "vertical"]).nullable(),
      color: z.string().nullable(),
      thickness: z.number().nullable(),
      margin: z.number().nullable(),
    }),
    slots: [],
    description: "Thin line between sections.",
  },
  Separator: {
    props: z.object({
      orientation: z.enum(["horizontal", "vertical"]).nullable(),
    }),
    description: "Visual separator line.",
  },
  Heading: {
    props: z.object({
      text: z.string(),
      level: z.enum(["h1", "h2", "h3", "h4"]).nullable(),
      color: z.string().nullable(),
      align: z.enum(["left", "center", "right"]).nullable(),
    }),
    slots: [],
    description: "Heading text. h1 is largest, h4 is smallest.",
    example: { text: "Welcome", level: "h1" },
  },
  Paragraph: {
    props: z.object({
      text: z.string(),
      color: z.string().nullable(),
      align: z.enum(["left", "center", "right"]).nullable(),
      numberOfLines: z.number().nullable(),
      fontSize: z.number().nullable(),
    }),
    slots: [],
    description: "Body text for descriptions and longer content.",
    example: { text: "This is a paragraph of body text." },
  },
  Label: {
    props: z.object({
      text: z.string(),
      color: z.string().nullable(),
      bold: z.boolean().nullable(),
      size: z.enum(["xs", "sm", "md"]).nullable(),
    }),
    slots: [],
    description:
      "Small utility text for captions, form labels, and secondary information.",
    example: { text: "Status", size: "sm" },
  },
  Text: {
    props: z.object({
      text: z.string(),
      variant: z.enum(["body", "caption", "muted", "lead", "code"]).nullable(),
    }),
    description: "Paragraph text.",
    example: { text: "Hello, world!" },
  },
  Image: {
    props: z.object({
      src: z.string().nullable(),
      alt: z.string().nullable(),
      width: z.number().nullable(),
      height: z.number().nullable(),
      resizeMode: z.enum(["cover", "contain", "stretch", "center"]).nullable(),
      borderRadius: z.number().nullable(),
    }),
    slots: [],
    description: "Image. Provide a source URL and optional dimensions.",
    example: {
      src: "https://picsum.photos/300/200",
      alt: "Photo",
      width: 300,
      height: 200,
    },
  },
  Avatar: {
    props: z.object({
      src: z.string().nullable(),
      name: z.string().nullable(),
      initials: z.string().nullable(),
      size: z.enum(["sm", "md", "lg", "xl"]).nullable(),
      backgroundColor: z.string().nullable(),
    }),
    slots: [],
    description:
      "Circular avatar. Shows the image, or initials from name or initials.",
    example: { name: "Jane Doe", size: "md" },
  },
  Badge: {
    props: z.object({
      label: z.string().nullable(),
      text: z.string().nullable(),
      variant: z
        .enum([
          "default",
          "secondary",
          "info",
          "success",
          "warning",
          "error",
          "destructive",
          "outline",
        ])
        .nullable(),
    }),
    slots: [],
    description: "Small status label. Set label or text.",
    example: { label: "New", variant: "info" },
  },
  Chip: {
    props: z.object({
      label: z.string(),
      selected: z.boolean().nullable(),
      backgroundColor: z.string().nullable(),
    }),
    events: ["press", "remove"],
    slots: [],
    description: "Tag or filter chip. Bind on.press or on.remove.",
  },
  Alert: {
    props: z.object({
      title: z.string(),
      message: z.string().nullable(),
      type: z.enum(["info", "success", "warning", "error"]).nullable(),
    }),
    description: "Alert banner.",
    example: {
      title: "Note",
      message: "Your changes have been saved.",
      type: "success",
    },
  },
  Button: {
    props: z.object({
      label: z.string(),
      variant: z
        .enum(["primary", "secondary", "danger", "outline", "ghost"])
        .nullable(),
      size: z.enum(["sm", "md", "lg"]).nullable(),
      disabled: z.boolean().nullable(),
      loading: z.boolean().nullable(),
    }),
    events: ["press"],
    slots: [],
    description: "Pressable button. Bind on.press for the handler.",
    example: { label: "Submit", variant: "primary" },
  },
  Link: {
    props: z.object({
      label: z.string(),
      href: z.string(),
    }),
    events: ["press"],
    description: "Link. href is the URL. Bind on.press for an in-app handler.",
  },
  TextInput: {
    props: z.object({
      placeholder: z.string().nullable(),
      value: z.string().nullable(),
      secureTextEntry: z.boolean().nullable(),
      keyboardType: z
        .enum(["default", "email-address", "numeric", "phone-pad", "url"])
        .nullable(),
      multiline: z.boolean().nullable(),
      numberOfLines: z.number().nullable(),
      label: z.string().nullable(),
      flex: z.number().nullable(),
    }),
    events: ["submit", "focus", "blur"],
    slots: [],
    description:
      "Text field. Use { $bindState } on value so what the user types is stored at that path.",
    example: { placeholder: "Enter text...", label: "Name" },
  },
  Input: {
    props: z.object({
      label: z.string(),
      name: z.string(),
      type: z.enum(["text", "email", "password", "number"]).nullable(),
      placeholder: z.string().nullable(),
      value: z.string().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    events: ["submit", "focus", "blur"],
    description:
      "Labeled text input. Use { $bindState } on value. checks accepts required, email, and minLength.",
    example: {
      label: "Email",
      name: "email",
      type: "email",
      placeholder: "you@example.com",
    },
  },
  Textarea: {
    props: z.object({
      label: z.string(),
      name: z.string(),
      placeholder: z.string().nullable(),
      rows: z.number().nullable(),
      value: z.string().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    description: "Multi-line text input. Use { $bindState } on value.",
  },
  SearchBar: {
    props: z.object({
      placeholder: z.string().nullable(),
      value: z.string().nullable(),
    }),
    events: ["submit"],
    description: "Search field. Bind on.submit to run the search.",
  },
  Select: {
    props: z.object({
      label: z.string(),
      name: z.string(),
      options: z.array(z.string()),
      placeholder: z.string().nullable(),
      value: z.string().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    events: ["change"],
    description:
      "Dropdown. options is a list of strings. Use { $bindState } on value.",
  },
  Checkbox: {
    props: z.object({
      label: z.string().nullable(),
      name: z.string().nullable(),
      checked: z.boolean().nullable(),
      disabled: z.boolean().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    events: ["change"],
    description: "Checkbox. Use { $bindState } on checked.",
  },
  Radio: {
    props: z.object({
      label: z.string(),
      name: z.string(),
      options: z.array(z.string()),
      value: z.string().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    events: ["change"],
    description:
      "Radio group. options is a list of strings. Use { $bindState } on value.",
  },
  Switch: {
    props: z.object({
      label: z.string().nullable(),
      name: z.string().nullable(),
      checked: z.boolean().nullable(),
      disabled: z.boolean().nullable(),
      checks: validationChecks,
      validateOn: validateOn,
    }),
    events: ["change"],
    description: "On/off switch. Use { $bindState } on checked.",
  },
  Slider: {
    props: z.object({
      label: z.string().nullable(),
      min: z.number().nullable(),
      max: z.number().nullable(),
      step: z.number().nullable(),
      value: z.number().nullable(),
      color: z.string().nullable(),
    }),
    events: ["change"],
    description: "Numeric slider. Use { $bindState } on value.",
  },
  Spinner: {
    props: z.object({
      size: z.enum(["small", "large", "sm", "md", "lg"]).nullable(),
      color: z.string().nullable(),
      label: z.string().nullable(),
    }),
    slots: [],
    description: "Loading indicator.",
  },
  ProgressBar: {
    props: z.object({
      progress: z.number(),
      color: z.string().nullable(),
      trackColor: z.string().nullable(),
      height: z.number().nullable(),
    }),
    slots: [],
    description: "Horizontal progress bar. progress is from 0 to 1.",
  },
  Progress: {
    props: z.object({
      value: z.number(),
      max: z.number().nullable(),
      label: z.string().nullable(),
    }),
    description: "Progress bar. value is from 0 to max (default 100).",
    example: { value: 65, max: 100, label: "Upload progress" },
  },
  Card: {
    props: z.object({
      title: z.string().nullable(),
      subtitle: z.string().nullable(),
      description: z.string().nullable(),
      padding: z.number().nullable(),
      backgroundColor: z.string().nullable(),
      borderRadius: z.number().nullable(),
      elevated: z.boolean().nullable(),
      maxWidth: z.enum(["sm", "md", "lg", "full"]).nullable(),
      centered: z.boolean().nullable(),
    }),
    slots: ["default"],
    description:
      "Card container with an optional title. subtitle and description are the line under the title.",
    example: { title: "Details", description: "Your account summary" },
  },
  ListItem: {
    props: z.object({
      title: z.string(),
      subtitle: z.string().nullable(),
      leading: z.string().nullable(),
      trailing: z.string().nullable(),
      showChevron: z.boolean().nullable(),
    }),
    events: ["press"],
    description:
      "List row with a title, subtitle, and optional side text. Bind on.press.",
    example: {
      title: "Settings",
      subtitle: "Manage your preferences",
      showChevron: true,
    },
  },
  Tabs: {
    props: z.object({
      tabs: z.array(z.object({ label: z.string(), value: z.string() })),
      defaultValue: z.string().nullable(),
      value: z.string().nullable(),
    }),
    events: ["change"],
    description: "Tab list. Use { $bindState } on value for the active tab.",
  },
  Accordion: {
    props: z.object({
      items: z.array(z.object({ title: z.string(), content: z.string() })),
      type: z.enum(["single", "multiple"]).nullable(),
    }),
    description: "Collapsible sections. type single keeps one section open.",
  },
  Collapsible: {
    props: z.object({
      title: z.string(),
      defaultOpen: z.boolean().nullable(),
    }),
    slots: ["default"],
    description:
      "Section that expands when its title is pressed. Children are the content.",
  },
  Dialog: {
    props: z.object({
      title: z.string(),
      description: z.string().nullable(),
      openPath: z.string(),
    }),
    slots: ["default"],
    description:
      "Modal dialog. openPath is a boolean state path. Use setState to open and close it.",
  },
  Modal: {
    props: z.object({
      visible: z.boolean(),
      title: z.string().nullable(),
      animationType: z.enum(["slide", "fade", "none"]).nullable(),
    }),
    slots: ["default"],
    description: "Modal overlay. Use { $bindState } on visible.",
  },
  Tooltip: {
    props: z.object({
      content: z.string(),
      text: z.string(),
    }),
    description: "Hint shown for the text it labels.",
  },
  Skeleton: {
    props: z.object({
      width: z.string().nullable(),
      height: z.string().nullable(),
      rounded: z.boolean().nullable(),
    }),
    description:
      "Loading placeholder. width and height are lengths such as 120 or 100%.",
  },
  Table: {
    props: z.object({
      columns: z.array(z.string()),
      rows: z.array(z.array(z.string())),
      caption: z.string().nullable(),
    }),
    description:
      "Data table. columns are header labels. rows is a 2D array of cell strings.",
    example: {
      columns: ["Name", "Role"],
      rows: [
        ["Alice", "Admin"],
        ["Bob", "User"],
      ],
    },
  },
  DropdownMenu: {
    props: z.object({
      label: z.string(),
      items: z.array(z.object({ label: z.string(), value: z.string() })),
      value: z.string().nullable(),
    }),
    events: ["select"],
    description:
      "Menu opened from a button. items are { label, value }. Use { $bindState } on value.",
  },
  Pagination: {
    props: z.object({
      totalPages: z.number(),
      page: z.number().nullable(),
    }),
    events: ["change"],
    description: "Page navigation. Use { $bindState } on page.",
  },
  Carousel: {
    props: z.object({
      items: z.array(
        z.object({
          title: z.string().nullable(),
          description: z.string().nullable(),
        }),
      ),
    }),
    description:
      "Slides shown one at a time. Each item has a title and a description.",
  },
  Popover: {
    props: z.object({
      trigger: z.string(),
      content: z.string(),
    }),
    description: "Shows content when the trigger is pressed.",
  },
};

export const nshActionDefinitions = {
  openURL: {
    params: z.object({ url: z.string() }),
    description: "Open a URL with the system handler.",
  },
  showAlert: {
    params: z.object({
      title: z.string(),
      message: z.string().nullable(),
    }),
    description: "Show the platform alert dialog.",
  },
};

/** React Native standard names that this catalog implements. */
export const standardComponentDefinitions = {
  Container: nshComponentDefinitions.Container,
  Row: nshComponentDefinitions.Row,
  Column: nshComponentDefinitions.Column,
  ScrollContainer: nshComponentDefinitions.ScrollContainer,
  SafeArea: nshComponentDefinitions.SafeArea,
  Spacer: nshComponentDefinitions.Spacer,
  Pressable: nshComponentDefinitions.Pressable,
  Divider: nshComponentDefinitions.Divider,
  Heading: nshComponentDefinitions.Heading,
  Paragraph: nshComponentDefinitions.Paragraph,
  Label: nshComponentDefinitions.Label,
  Image: nshComponentDefinitions.Image,
  Avatar: nshComponentDefinitions.Avatar,
  Badge: nshComponentDefinitions.Badge,
  Chip: nshComponentDefinitions.Chip,
  Button: nshComponentDefinitions.Button,
  TextInput: nshComponentDefinitions.TextInput,
  Switch: nshComponentDefinitions.Switch,
  Checkbox: nshComponentDefinitions.Checkbox,
  Slider: nshComponentDefinitions.Slider,
  SearchBar: nshComponentDefinitions.SearchBar,
  Spinner: nshComponentDefinitions.Spinner,
  ProgressBar: nshComponentDefinitions.ProgressBar,
  Card: nshComponentDefinitions.Card,
  ListItem: nshComponentDefinitions.ListItem,
  Modal: nshComponentDefinitions.Modal,
};
