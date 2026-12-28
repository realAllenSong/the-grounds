# Contributing to The Grounds

If you study, work or live at UVA, you can see things I can't check from far away. Corrections are the most useful thing you can send.

## Getting started

```bash
git clone https://github.com/realAllenSong/the-grounds.git
cd the-grounds/web
npm install
npm run dev
```

Open http://localhost:7373.

## Fix how a building looks

1. Find its line in `campus/looks.json`. The name is the one OpenStreetMap uses, and the page's search shows it.
2. Change what is wrong:

   | Field | What to write |
   |---|---|
   | `wall`, `wallHex` | `redbrick`, `brownbrick`, `concrete`, `glass`, `whitepaint`, `stone` or `metal`, and the colour |
   | `trim` | `white`, `cream`, `limestone`, `concrete`, `darkmetal` or `none` |
   | `floors` | floors above ground |
   | `roof`, `roofHex` | `flat`, `hip` or `gable`, and the colour |
   | `windows` | `kind` (`sash`, `punched`, `ribbon`, `curtain`, `slot`, `arch`), width `w`, height `h` and spacing `bay` in metres, panes across `nx` and up `nz` |
   | `ground`, `top` | the same, when the first or last floor has different windows |
   | `entrances` | `side` (`N`, `S`, `E`, `W`), `type` (`plain`, `portico`, `canopy`, `loggia`, `glassbox`, `arch`, `pediment`), `columns`, `width` |
   | `unseen` | what you still could not see |

3. From the top folder, check it and build the page's data:

   ```bash
   python3 campus/check_looks.py --wanted
   python3 campus/dress.py
   ```

4. Reload the page, search for the building and look at it.

[docs/WANTED.md](docs/WANTED.md) lists the buildings that need it most.

## Add a room

Rooms made from photographs are in `web/src/places.js`. Each one has a size, colours and a `build` function that places the furniture. `campus/rooms.json` holds notes on what the real rooms look like. Start by copying a room that is close to yours.

## Fix a path, an outline or a name

Those come from OpenStreetMap. Correct it [there](https://www.openstreetmap.org), so everyone gets it, then open an issue here so the page picks it up.

## Pull requests

- One building or one topic per pull request.
- Add a before and an after picture of the page from the same place.
- Say how you know: you were there, or a link to a photograph.
- Don't add other people's photographs, University logos or anything from a floor plan that isn't public. Offices, labs and dorm rooms stay invented on purpose.
- Open an issue first for larger changes.

## License and contributor agreement

The Grounds is offered under the [GNU AGPL v3](LICENSE) (with the attribution terms in [NOTICE](NOTICE)) and, separately, under commercial licences. So that both stay possible, every contributor signs the [Contributor License Agreement](CLA.md) once: you assign the copyright in your contributions to the project's owner (or, where that is not possible, grant a licence that allows relicensing), and confirm the work is yours to give. When you open your first pull request, a bot asks you to sign by posting a comment. A pull request cannot be merged before that.

## Questions

Open an issue, or write to song@entropinia.com.
