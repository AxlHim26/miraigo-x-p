export default ({ config }) => {
  if (process.env.MIRAIGO_WEB_DEV !== '1') return config;
  return { ...config, web: { ...config.web, output: 'single' } };
};
