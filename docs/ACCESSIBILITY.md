# IntentCart – Accessibility Documentation

## 1. Introduction

Accessibility is the practice of designing and developing applications that can be used by people with different abilities, needs, and preferences.

IntentCart includes accessibility features intended to make the shopping experience more comfortable and usable for a wider range of customers.

The implementation includes reduced-motion controls, ARIA attributes, keyboard focus styling, and screen-reader support for selected interface updates and messages.

## 2. Types of Accessibility Implemented

IntentCart currently includes the following accessibility techniques:

1. Motion accessibility.
2. Keyboard accessibility.
3. Screen-reader accessibility.
4. Accessible interface feedback.

### 2.1 Motion Accessibility

Motion accessibility helps people who experience discomfort, dizziness, nausea, or distraction from animations, transitions, and scrolling effects.

Some people with vestibular disorders or motion sensitivity may find excessive movement on websites uncomfortable.

IntentCart provides a Reduce Motion control that allows customers to reduce animations and transitions across the interface.

### 2.2 Keyboard Accessibility

Keyboard accessibility allows users to interact with website controls without depending entirely on a mouse.

IntentCart uses a native HTML button for its motion control and provides a visible focus indicator using the CSS `:focus-visible` selector.

This helps keyboard users identify which control currently has focus.

### 2.3 Screen-Reader Accessibility

Screen readers convert interface information into speech or other accessible output.

IntentCart uses ARIA attributes to provide additional information about selected interface elements.

Examples include:

- `aria-label`: Provides an accessible name for controls.
- `aria-pressed`: Communicates the current state of the motion toggle.
- `aria-hidden`: Hides decorative elements that do not need to be announced.
- `aria-live`: Announces selected dynamic content updates.
- `role="alert"`: Identifies important messages such as form errors.
- `role="status"`: Identifies status information.

These attributes help assistive technologies interpret interface elements.

## 3. Why We Implemented Accessibility

Accessibility was included to improve the usability of IntentCart for customers with different needs.

The main reasons include:

### Reducing Motion Discomfort

Some customers experience discomfort when websites contain excessive animation or smooth-scrolling effects.

Providing a reduced-motion option gives these customers greater control over their browsing experience.

### Supporting Keyboard Users

Not every customer navigates using a mouse.

Visible focus styling helps keyboard users understand where they are on the page and which control they can interact with.

### Improving Screen-Reader Communication

Without accessible labels and announcements, screen-reader users may not understand the purpose or state of certain interface elements.

ARIA attributes provide additional information to assistive technologies.

### Improving Overall Usability

Accessibility improvements can also benefit people using mobile devices, people with temporary impairments, and customers browsing in situations where traditional interaction methods are inconvenient.

## 4. Who Benefits from These Features?

| Users                                               | How the features help                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------- |
| People with vestibular disorders                    | Reduced animations and transitions can make browsing more comfortable |
| People with motion sensitivity                      | Provides control over website movement                                |
| Keyboard-only users                                 | Visible focus indicators help with navigation                         |
| Screen-reader users                                 | ARIA labels and announcements communicate interface information       |
| People with visual or cognitive accessibility needs | Clear control states and interface feedback can improve usability     |
| General users                                       | More control and predictable interface behavior                       |

These features support accessibility, but they do not guarantee that every part of IntentCart is accessible to every user.

## 5. How Reduced Motion Was Integrated

The reduced-motion feature was implemented in:

`public/js/accessibility.js`

The implementation uses JavaScript, CSS, browser media queries, and local storage.

### Step 1: Detecting the Operating System Preference

The application checks the browser's reduced-motion preference:

```javascript
const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
```

This allows IntentCart to detect whether the customer has enabled reduced motion in their operating system or browser settings.

### Step 2: Loading the Saved Preference

The application uses local storage to remember the customer's preference.

```javascript
const STORAGE_KEY = "intentcart.reduceMotion";
```

It retrieves the saved setting:

```javascript
savedPreference = localStorage.getItem(STORAGE_KEY);
```

If no preference has been saved, the application uses the operating system preference.

```javascript
let reducedMotion =
  savedPreference === null ? mediaQuery.matches : savedPreference === "reduce";
```

This means customers do not have to manually configure reduced motion if their operating system already requests it.

### Step 3: Applying Reduced-Motion CSS

JavaScript dynamically creates a style element and adds CSS rules.

The main selector is:

```css
html[data-motion-reduced="true"] *,
html[data-motion-reduced="true"] *::before,
html[data-motion-reduced="true"] *::after {
  animation-duration: 0.01ms !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  scroll-behavior: auto !important;
}
```

When reduced motion is enabled:

- Animations are effectively shortened.
- Repeated animations are limited.
- Transitions are effectively removed.
- Smooth scrolling is disabled.

The application also sets an attribute on the HTML element:

```javascript
document.documentElement.setAttribute(
  "data-motion-reduced",
  String(reducedMotion),
);
```

This attribute allows CSS to apply the appropriate behavior throughout the page.

### Step 4: Creating the Motion Toggle

The application dynamically creates a button:

```javascript
const button = document.createElement("button");

button.id = "intentcart-motion-toggle";
button.type = "button";
```

The button is positioned at the bottom-right corner of the screen.

Its label changes depending on the selected preference:

- Reduce motion: On
- Reduce motion: Off

This makes the setting easy to identify.

### Step 5: Adding Screen-Reader Information

The button uses:

```javascript
button.setAttribute("aria-pressed", String(reducedMotion));
```

It also receives an accessible label:

```javascript
button.setAttribute(
  "aria-label",
  reducedMotion
    ? "Reduced motion is enabled. Click to allow motion."
    : "Reduced motion is disabled. Click to reduce motion.",
);
```

This communicates both the current state and the action available to the customer.

### Step 6: Saving the Customer's Preference

When the customer clicks the button, the application changes the preference:

```javascript
reducedMotion = !reducedMotion;
```

It then saves the selection:

```javascript
localStorage.setItem(STORAGE_KEY, reducedMotion ? "reduce" : "full");
```

This allows the application to retrieve the selected preference during subsequent visits in the same browser.

### Step 7: Detecting Operating System Changes

The application listens for changes to the operating system's reduced-motion preference:

```javascript
mediaQuery.addEventListener("change", (event) => {
  if (savedPreference === null) {
    reducedMotion = event.matches;
    applyPreference();
  }
});
```

This is intended to keep the application synchronized with the operating system when the customer has not chosen a personal preference.

## 6. Other Accessibility Integrations

In addition to reduced motion, selected IntentCart pages contain accessibility attributes.

### Form Error Messages

Some authentication and checkout forms use:

```html
<p role="alert"></p>
```

This helps screen readers identify important validation and error messages.

### Dynamic Product Information

The product page uses:

```html
<p aria-live="polite">Finding products...</p>
```

This helps assistive technologies announce relevant updates without unnecessarily interrupting the user.

### Search Controls

The product search input and button use accessible labels:

```html
aria-label="Search products"
```

```html
aria-label="Submit search"
```

This makes their purpose clearer to assistive technologies.

### Decorative Elements

Decorative icons use:

```html
aria-hidden="true"
```

This prevents screen readers from announcing decorative symbols that do not provide meaningful information.

### Keyboard Focus

The motion toggle includes:

```css
#intentcart-motion-toggle:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 3px;
}
```

This provides a visible focus indicator when navigating with a keyboard.

## 7. How Functional Is the Accessibility Implementation?

The current implementation provides useful accessibility support.

### What Works

- The application detects the operating system's reduced-motion preference.
- Customers can manually enable or disable reduced motion.
- The preference is saved in local storage.
- Animations and transitions are effectively minimized when reduced motion is enabled.
- The motion toggle communicates its state through ARIA attributes.
- The toggle has a visible keyboard focus indicator.
- Selected form errors and dynamic product updates have screen-reader-oriented announcements.
- Decorative elements can be excluded from screen-reader output.

### Current Limitations

Accessibility is an ongoing process, and the current implementation does not establish full WCAG compliance.

The following areas still require review and testing:

- All interactive elements should have accessible names.
- All important functionality should be usable through a keyboard.
- Text and interface colors should meet appropriate contrast requirements.
- Images should have meaningful alternative text where necessary.
- Form fields should have properly associated labels.
- Focus should remain visible and follow a logical order.
- Dynamic updates should be announced appropriately.
- The complete application should be tested with screen readers and keyboard navigation.

The reduced-motion implementation also needs a small improvement: the operating-system preference listener checks the initially loaded preference rather than whether the customer has since made a manual selection. Updating that logic will prevent later operating-system changes from overriding a saved manual choice.

## 8. Accessibility Testing Recommendations

The following tests are recommended:

| Test                                               | Expected result                                                        |
| -------------------------------------------------- | ---------------------------------------------------------------------- |
| Enable reduced motion in operating system settings | IntentCart should initially reduce motion                              |
| Use the motion toggle                              | Motion behavior should change                                          |
| Refresh the page                                   | The saved preference should be retained                                |
| Navigate using Tab                                 | Interactive controls should receive visible focus                      |
| Use a screen reader                                | Accessible labels and important announcements should be understandable |
| Submit an invalid form                             | Relevant error messages should be announced                            |
| Inspect text contrast                              | Text and controls should remain distinguishable                        |
| Zoom the page                                      | Content should remain usable without unnecessary horizontal scrolling  |

Recommended testing tools include:

- Google Lighthouse Accessibility Audit.
- axe DevTools.
- NVDA Screen Reader.
- Browser keyboard navigation.
- Chrome DevTools.

## 9. Conclusion

IntentCart incorporates accessibility features that improve the experience for customers with different interaction preferences and accessibility needs.

The reduced-motion feature is particularly important because it gives customers control over website animations and transitions while respecting their operating system preferences.

ARIA attributes, screen-reader announcements, and keyboard focus styling provide additional support.

Although these implementations improve accessibility, further testing and refinement are necessary before claiming full accessibility compliance.
