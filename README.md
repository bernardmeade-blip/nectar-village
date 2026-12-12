# Nectar Village

A self-contained HTML5 Canvas pixel-art animation depicting an office floor above an underground OpenStack and cloud services layer.

## Running Locally

Open [`index.html`](./index.html) directly in any modern web browser—no build step or external dependencies required.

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
