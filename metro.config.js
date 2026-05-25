// Default Metro config for Expo, extended so .json quiz data and audio assets
// are bundled for fully offline operation.
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

config.resolver.assetExts.push('mp3', 'wav', 'lottie');

module.exports = config;
