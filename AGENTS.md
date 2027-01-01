# Using React Fancy 5.x

Use the package exports and import its styles in the host. Keep components
controlled through their existing props; see README.md and docs/ for usage.

ReasonTag shows a reason, confidence and optional sources for a value. Source
addresses pass through the existing component sanitizer, including the 5.x
policy for blob URLs. Refused addresses preserve labels without links. Use the
latest 5.x patch when displaying sources supplied by agents or other people.
