---
title: Map Segments
category: Misc
order: 35
---

# Map Segments Unclickable Issue

Older Congatudo builds could create a segment that appeared as a coloured label on the map but
could not be selected. The affected area often rendered as blue floor even though the segment
and its triangle existed.

## What caused it

Cecotec/Conga segment layers can start as outlines. Congatudo fills the room interior from a
seed pixel before rendering the layer. Two problems could prevent that:

- The fill seed could land on the outline itself or inside an obstacle, so the fill had no floor
  pixel to expand into and the room stayed hollow.
- Filled pixels were not sorted before RLE compression, which could drop real pixels and invent
  phantom ones.

Both issues are fixed in **2026.12.2 and newer**. The room interior is now part of the segment
layer and the segment can be selected by clicking its coloured area or its triangle label.

## Selecting segments now

- Click anywhere inside the segment's coloured area, or
- Click the segment's triangle label.

Triangle labels are valid click targets. This also works when a label is placed over an obstacle
or another unsegmented pixel.

## If a segment is still unselectable

1. Update Congatudo to **2026.12.2** or newer and refresh the map.
2. Make sure the robot has completed a full cleanup and returned to its dock without interruption,
   and that persistent maps are enabled.
3. Use **Zones** mode to clean the area in the meantime.

If the problem persists on a newer version, please report it with the map data and the segment ID
shown on the map.
