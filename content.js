// ===============================================================
// SITE CONTENT - the only file you need to edit for day-to-day changes
//
// REPO STRUCTURE
//   images/board/          <- cork board images only: 01.jpg ... 46.jpg
//   parques-exo-urbanos/   <- one folder per project, at the repo root,
//     01.jpg                  named after its title
//     02.jpg, 03.jpg ...   <- 01 is the grid cover, the rest show in the project view
//   index.html, content.js, app.js, styles.css
//
// File names are two digits, zero-padded, starting at 01.
//
// THE FOLDER NAME COMES FROM THE TITLE, so the two always stay in sync:
// lowercase, accents removed, anything that isn't a letter or digit becomes
// a hyphen.  'vivienda<br>múltiple' -> vivienda-multiple/
//                'pasaje y ...'        -> pasaje-y/
// If you rename a title, rename its folder the same way.
//
// ADDING A PROJECT: add one line to "projects" below, then create the folder
// that matches its title and upload the images. Order here = order on the grid.
//
// PROJECT FIELDS
//   title        shown on the grid; use <br> for a line break (required)
//   images       how many images are in the folder          (required)
//   folder       optional: use a different folder name than the title gives (e.g. 'Art_Alley', case-sensitive)
//   description  optional text for the project view
//   specs        optional list, e.g. { typology: 'housing', year: '2024' }
// ===============================================================
const SITE = {
    extensions: ['jpg', 'jpeg', 'webp', 'png'], // tried in order; keep only the one you use once files are final

    // plain text shown at the bottom of the page
    footerText: 'strategy & design',

    // where project folders live: '' = repo root. Use 'work/' to put them inside a folder called work.
    projectDir: '',

    // the cork board has its own image set (full path from the repo root, no trailing slash)
    board: { folder: 'images/board', images: 46 },

    projects: [
        { title: 'parques<br>exo-urbanos', images: 4 },
        { title: 'vivienda<br>Canning Diagonal', folder: 'Housing_Canning_Diagonal', images: 10 },
        { title: 'nido', images: 4 },
        { title: 'pasaje<br>de artes', folder: 'Art_Alley', images: 7 },
        { title: 'coordinación<br>modular', folder: 'Modullar_coordination', images: 12 },
        { title: 'espacio<br>del arte', images: 4 },
        { title: 'vivienda<br>colectiva', images: 4 },
        { title: 'estructura<br>urbana', images: 4 },
        { title: 'ma - s to', images: 4 },
        { title: 'línies', images: 4 }
    ]
};
