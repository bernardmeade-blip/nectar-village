# Nectar Village 3.0

Open [index.html](./index.html) in a WebGL browser to explore the three-level diorama. Three.js is bundled locally. Use 1-4 for camera views, drag to orbit, Shift-drag to pan, scroll or pinch to zoom, R to reset and F for fullscreen. The lighting button switches between day and night. Pause or resume the village with the playback button or Space. Each station receives parcels from its conveyor, processes them and returns them to a reserved gap. Some parcels travel straight through.

The office opens at 08:25. Staff arrive from 08:30, work at their desks, take coffee breaks and attend table and whiteboard meetings. The speed control cycles through 1x, 3x and 8x. Use Night or Morning to skip ahead. Run `node tests/office.cjs` to check the 3D workday.

## Classic 2.7

A self-contained HTML5 Canvas pixel-art animation depicting an office floor above an underground OpenStack and cloud services layer.

## Running Locally

Open [`classic.html`](./classic.html) directly in any modern web browser—no build step or external dependencies required.

## What's Inside

- **Office Floor**: 10 animated staff members cycling through arrivals, desk work, coffee breaks, conversations, and evening departures with a full day/night cycle.
- **Underground Cloud Services**: 12 animated service stations (`Keystone`, `Nova`, `Neutron`, `Cinder`, `Swift`, `Barbican`, `Glance`, `Octavia`, `Magnum`, `RabbitMQ`, `MariaDB`, `Prometheus`), conveyor belts, worker bots, and live signal pulses routed from desks to services.

## Controls

Move the mouse or tap the screen to reveal the bottom control bar (auto-hides after 2.5 seconds):

- **Pause / Play** (or `Space`) — pause or resume the animation
- **1× / 3× / 8×** — cycle simulation speed
- **Night / Morning** — jump between daytime and night shift
- **Full screen** (or `f`) — toggle fullscreen mode

## Simulation checks

Run `node tests/simulation.cjs` to check furniture-aware walking routes across six simulated days, workstation seating, the whiteboard meeting/write/erase cycle, frame drawing and the main controls. The checks also cover parcel conservation, robot ownership, inbound/outbound transfers and uncollected conveyor traffic.
