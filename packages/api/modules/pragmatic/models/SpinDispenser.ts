export class SpinDispenser {
  public static getSpin(
    _slotArea: unknown,
    _index: unknown,
    _counter: unknown,
    _bet: unknown,
    _lines: unknown,
    _doubleChance: unknown,
    _reelSet: unknown,
    _win: unknown,
    _currentLog: unknown,
    _user: unknown,
    _freeSpins: unknown,
  ): void {
    // if there is no log, then a normal spin, state Spin
    // if there is no win and no respin in the previous spin, then a normal spin, state Spin
    // if there is no win, but there is a respin in the previous spin, then LastRespin
    // if there is a win, but no respin in the previous spin, then FirstRespin
    // if there is a win, and there is a respin or FirstRespin, then Respin
    // if free games have fallen out, then FirstFreeSpin
    // if free games have been added, then AddFreeSpin
    // if there are free games in progress, then FreeSpin
  }
}
