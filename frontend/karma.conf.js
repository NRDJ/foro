// Configuración de Karma: ejecuta las pruebas unitarias (Jasmine) en Chrome y genera la cobertura.
// - npm test             → abre Chrome y vuelve a ejecutar las pruebas al guardar cambios
// - npm run test:ci      → Chrome sin ventana, una sola vez, con cobertura (la que lee SonarQube)
// El reporte lcov queda en coverage/frontend/lcov.info y el HTML en coverage/frontend/index.html.

module.exports = function (config) {
  config.set({
    basePath: '',
    frameworks: ['jasmine'],
    plugins: [
      require('karma-jasmine'),
      require('karma-chrome-launcher'),
      require('karma-jasmine-html-reporter'),
      require('karma-coverage'),
    ],
    client: {
      jasmine: {},
    },
    jasmineHtmlReporter: {
      suppressAll: true,
    },
    coverageReporter: {
      dir: require('path').join(__dirname, './coverage/frontend'),
      subdir: '.',
      reporters: [{ type: 'html' }, { type: 'lcovonly', file: 'lcov.info' }, { type: 'text-summary' }],
      // La ejecución falla si la cobertura baja del 80% exigido por la pauta.
      check: {
        global: { statements: 80, branches: 80, functions: 80, lines: 80 },
      },
    },
    reporters: ['progress', 'kjhtml'],
    browsers: ['Chrome'],
    customLaunchers: {
      ChromeSinVentana: {
        base: 'ChromeHeadless',
        flags: ['--no-sandbox'],
      },
    },
    restartOnFileChange: true,
  });
};
