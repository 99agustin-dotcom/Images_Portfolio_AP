// ===============================================================
// SITE CONTENT - the only file you need to edit for day-to-day changes
//
// REPO STRUCTURE
//   images/
//     board/               <- cork board images: 01.jpg, 02.jpg ... (board.images)
//     parque-ex-urbano/    <- one folder per project, named after its title
//       01.jpg             <- cover shown on the main grid
//       02.jpg, 03.jpg ... <- shown inside the project view
//
// File names are two digits, zero-padded, starting at 01.
// Use lowercase folder names with hyphens, no spaces or accents.
//
// THE FOLDER NAME COMES FROM THE TITLE, so the two always stay in sync:
// lowercase, accents removed, anything that isn't a letter or digit becomes
// a hyphen.  'vivienda<br>múltiple' -> images/vivienda-multiple/
//                'pasaje y ...'        -> images/pasaje-y/
// If you rename a title, rename its folder the same way.
//
// ADDING A PROJECT: add one line to "projects" below, then create the folder
// that matches its title and upload the images. Order here = order on the grid.
//
// PROJECT FIELDS
//   title        shown on the grid; use <br> for a line break (required)
//   images       how many images are in the folder          (required)
//   folder       optional: use a different folder name than the title gives
//   description  optional text for the project view
//   specs        optional list, e.g. { typology: 'housing', year: '2024' }
// ===============================================================
const SITE = {
    imageDir: 'images/',
    extensions: ['jpg', 'jpeg', 'webp', 'png'], // tried in order; keep only the one you use once files are final

    // the cork board has its own folder and image set
    board: { folder: 'board', images: 46 },

    projects: [
        { title: 'parques<br>exo-urbanos', images: 4 },
        { title: 'vivienda<br>Canning Diagonal', images: 4 },
        { title: 'hido', images: 4 },
        { title: 'pasaje<br>de artes', images: 4 },
        { title: 'coordinación<br>modular', images: 4 },
        { title: 'espacio<br>del arte', images: 4 },
        { title: 'vivienda<br>colectiva', images: 4 },
        { title: 'estructura<br>urbana', images: 4 },
        { title: 'ma - s to', images: 4 },
        { title: 'línies', images: 4 },
        { title: 'sistemas<br>modulares', images: 4 },
        { title: 'elemento<br>multiprogramático', images: 4 },
        { title: 'pino', images: 4 },
        { title: 'vivienda<br>familiar', images: 4 },
        { title: 'vivienda<br>periurbana', images: 4 },
        { title: 'edificis', images: 4 },
        { title: 'pc 3', images: 4 }
    ]
};
