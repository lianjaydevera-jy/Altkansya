(() => {
  if (!sessionStorage.getItem("altkansya.demo.session")) {
    location.replace(new URL("../login/index.html", document.baseURI).href);
  }
})();
