export class GameSettings {
  public all: { [key: string]: string } = {};

  constructor(init: string[]) {
    init.forEach((value) => {
      const tmp = value.split("=");
      if (tmp[0]) {
        this.all[tmp[0]] = tmp[1] || "";
      }
    });
  }
}
