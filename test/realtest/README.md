# 実機テスト

obnizAとobnizBを使った実機テストを行う。

```
npm run realtest
```
で実行される。

```
DEBUG=true npm run realtest
```
で通信ログが出る。

設定可能な環境変数(see test/realtest/config.js)

| key           | Default     | value                              |
|---------------|-------------|------------------------------------|
| DEBUG         | `undefined` | true for logout                    |
| LOCAL_CONNECT | `true`      | false for do not use local connect |
| OBNIZ_ID      |             | obnizID for checkboard             |
| OBNIZ_DEVICE  | `board1y`   | hardware for test target           |
| OBNIZA_ID     |             | obnizID for test target            |
| PORT          | 3001        | TCP port                           |

## Lua テスト(`tests/2x-lua-*.js`)

obnizA 上の Lua(`obniz.plugin.callWait`)から io / ad / pwm / uart / spi / i2c を操作し、相手側の checkBoard を obniz.js で操作・計測するテスト。
配線は obniz.js 版のテスト(`00`〜`06`)と同じで、番号は対応する obniz.js 版 + 20 にしている。

- ファームウェア 7.1.0 未満(`callWait` 非対応)の obnizA ではスキップされる
- 共通処理は `test/realtest/lua.js`(`luaWait` / `luaCleanup` など)
- 各テスト後に `luaCleanup` で Lua 側の uart / spi / i2c / pwm を止め、IO を入力に戻す

## 既知の問題

### I2C テストで obniz がリブートすることがある(7.1.0-beta.5, obnizb2)

`06-i2c` などを連続で実行すると、6〜8 回に 1 回ほど最初のテストが `Timeout of 60000ms exceeded` で失敗する。

- 前の実行で I2C(slave を含む)を使った obniz が、次の実行の `i2c0` start 直後にリブートしている
- リブートした側は `pingWait()` が返らず、`DEBUG=true` のログに `closed from remote` と、再接続時の `"boot_reason":"OWDT_RESET"` が出る
- `OWDT_RESET` は `esp_reset_reason()` の 4(`ESP_RST_PANIC`)を ROM の名前で表示したものと思われる(未確認)。原因はシリアルログが取れておらず未特定
- ファームウェアの不具合なので、テスト側では再試行せずに失敗として扱う

なお、I2C のデータ欠落(ESP32 の I2C slave はクロックストレッチがなく、割り込みが遅れると 32 バイトの RX FIFO があふれる)はこれとは別の問題で、`test/realtest/i2c.js` の分割送信と再試行で吸収している。
