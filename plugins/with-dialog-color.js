const { AndroidConfig, withAndroidColors, withAndroidStyles } = require('expo/config-plugins');

// The buttons in Android's own dialogs (delete, share or save) are teal unless the theme names a color.
// This is `accent` from src/ui/colors.ts.
const COLOR = '#C32B38';

module.exports = function withDialogColor(config) {
  config = withAndroidColors(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, { name: 'colorAccent', value: COLOR });
    return mod;
  });
  return withAndroidStyles(config, (mod) => {
    mod.modResults = AndroidConfig.Styles.assignStylesValue(mod.modResults, {
      add: true,
      parent: AndroidConfig.Styles.getAppThemeGroup(),
      name: 'colorAccent',
      value: '@color/colorAccent',
    });
    return mod;
  });
};
