# Salaheddine Ibnahmed, portfolio

Automation and industrial maintenance projects, with interactive 3D scenes.

**Live site: https://ibnahmed-salaheddine.github.io**

I am an electrical engineering student at EMSI Casablanca, looking for my first job.

## Projects

| Page | Content |
| --- | --- |
| [Digital twin of a motor](https://ibnahmed-salaheddine.github.io/digital-twin.html) | S7-1500, Node-RED, MQTT, Grafana, Unity |
| [Dosing and mixing station](https://ibnahmed-salaheddine.github.io/mixing-station.html) | TIA Portal, CPU 315-2 PN/DP, TP700 panel |
| [Power grid supervision](https://ibnahmed-salaheddine.github.io/scada.html) | S7-1500, WinCC, MATLAB/Simulink, Python |
| [Off-grid solar house](https://ibnahmed-salaheddine.github.io/solar-house.html) | MATLAB/Simulink, PVsyst, SketchUp |
| [Smart micro-farm](https://ibnahmed-salaheddine.github.io/micro-farm.html) | ESP32, C++, Python, Blynk |
| [Internship at Canpack](https://ibnahmed-salaheddine.github.io/canpack.html) | Electrical maintenance |

## How it is built

- Static HTML, CSS and JavaScript. No database, no form, no tracking.
- `js/motor.js`: the 3D motor, built in code with Three.js
- `js/mixer.js`: the station logic (steps, alarm, acknowledgement)
- `js/frequency.js`: the swing equation of the grid, ported from MATLAB
- `js/solar.js`: the 3D house and the real sun position on 21 December
- `vendor/`: Three.js 0.188.0 (MIT licence), hosted with the site

## Security

- A Content Security Policy blocks every script that does not come from the site.
- There are no passwords or keys in the files.
- The scripts never write HTML into the page.

## Run it on your computer

    python -m http.server 8123 --bind 127.0.0.1

Then open http://localhost:8123
