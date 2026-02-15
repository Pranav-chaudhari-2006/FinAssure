# Dark Mode Dashboard Refactor - Implementation Plan

## 1. Global Typography & Font System ✅ (Already Done)
- Inter font is already imported in index.css
- Need to reduce base font sizes from large to standard (14-16px)
- Establish clear hierarchy (H1: 24px → H2: 20px → Body: 14px)

## 2. Remove Refresh Button
- Line 397-404 in Dashboard.jsx - DELETE entire button
- Remove RefreshCw import from line 14

## 3. Fix Modal Backgrounds (White Patches)
- Reminder Popup (Line 284): bg-white → bg-slate-900
- Income Modal (Line 337): bg-white → bg-slate-900
- Update all text colors from gray-900 to white/gray-300

## 4. Stat Cards (Top 4 Flashcards)
- Already have dark backgrounds (bg-slate-900)  
- Need to ensure high contrast text
- Badge alignment is good

## 5. Financial Graphs
- Add translucent gradients with glow effects
- Already has some gradients, need to enhance with drop-shadow
- Remove placeholder bars if any

## 6. Reminders Widget Priority Colors
- Line 625: Currently all orange-500
- Need conditional colors based on priority:
  - High/Overdue → Red (border-red-500)
  - Medium → Orange (border-orange-500)
  - Low → Blue (border-blue-500)

## 7. Global Font Size Reset
- Update index.css base font-size to 14px
- Reduce all oversized text throughout

## 8. Profile Label Fix
- Check SidebarProfile component for "Student" label visibility

## 9. Spacing Improvements
- Reduce cramped areas
- Add breathing room to dense sections
