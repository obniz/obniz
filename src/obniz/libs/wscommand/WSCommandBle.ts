/**
 * @packageDocumentation
 * @ignore
 */
import { JsonBinaryConverter } from './jsonBinaryConverter';
import { gattPermissionBits } from '../embeds/bleHci/bleHelper';
import { WSCommandAbstract } from './WSCommandAbstract';
import { WSCommandBleHci } from './WSCommandBleHci';

export class WSCommandBle extends WSCommandAbstract {
  module = 11;

  uuidLength = 16 + 2;

  _CommandSetAdvData = 0;
  _CommandSetScanRespData = 1;
  _CommandStartAdv = 2;
  _CommandStopAdv = 3;
  _CommandScan = 4;
  _CommandStartScan = 4;
  _CommandStopScan = 5;
  _CommandScanResults = 6;
  _CommandConnect = 7;
  _CommandServices = 8;
  _CommandCharacteristics = 9;
  _CommandWriteCharacteristics = 10;
  _CommandReadCharacteristics = 11;
  _CommandRegisterNotifyCharacteristic = 12;
  _CommandUnregisterNotifyCharacteristic = 13;
  _CommandDescriptors = 14;
  _CommandWriteDescriptor = 15;
  _CommandReadDescriptor = 16;
  _CommandNotifyCharacteristic = 17;

  _CommandSetDeviceName = 19;
  _CommandServerStartPeripheral = 20;
  _CommandServerNotifyConnect = 21;
  _CommandServerAddService = 22;
  _CommandServerAddCharacteristic = 23;
  _CommandServerAddDescriptor = 24;
  _CommandServerWriteCharavteristicValue = 25;
  _CommandServerReadCharavteristicValue = 26;
  _CommandServerNotifyWriteCharavteristicValue = 27;
  _CommandServerNotifyReadCharavteristicValue = 28;
  _CommandServerWriteDescriptorValue = 29;
  _CommandServerReadDescriptorValue = 30;
  _CommandServerNotifyWriteDescriptorValue = 31;
  _CommandServerNotifyReadDescriptorValue = 32;
  _CommandServerNotifyCharavteristic = 33;
  _CommandServerStartStopService = 34;

  _CommandSecuritySetAuth = 35;
  _CommandSecuritySetEncryptionLevel = 36;
  _CommandSecuritySetEnableKeyTypes = 37;
  _CommandSecuritySetKeyMaxSize = 38;
  _CommandSecuritySetIOCapability = 39;
  _CommandSecurityClearBondingDevices = 40;

  // obnizOS >= 8.0.0 (NimBLE) central security
  _CommandPairing = 46;
  _CommandPasskey = 47;
  _CommandBondGet = 48;
  _CommandBondSet = 49;
  _CommandBondDelete = 50;

  /** An extended advertisement follows this many bytes. Its 10th byte tells it apart. */
  private readonly _ScanResultExtendedHeaderLength = 18;
  /** Legacy scan results are always this long. Shorter ones are the compact form. */
  _ScanResultLegacyLength = 86;

  _CommandScanResultsDevice = {
    breder: 0x01,
    ble: 0x02,
    dumo: 0x03,
  };

  /// BLE device address type
  _CommandScanResultsDeviceAddress = {
    public: 0x00,
    random: 0x01,
    rpa_public: 0x02,
    rpa_random: 0x03,
  };

  _CommandScanResultsEvet = {
    inquiry_result: 0 /* !< Inquiry result for a peer device. */,
    inquiry_complete: 1 /* !< Inquiry complete. */,
    discovery_result: 2 /* !< Discovery result for a peer device. */,
    discovery_ble_result: 3 /* !< Discovery result for BLE GATT based service on a peer device. */,
    discovery_cmoplete: 4 /* !< Discovery complete. */,
    discovery_di_cmoplete: 5 /* !< Discovery complete. */,
    cancelled: 6 /* !< Search cancelled */,
  };

  _CommandScanResultsBleEvent = {
    connectable_advertisemnt: 0x00 /* !< Connectable undirected advertising (ADV_IND) */,
    connectable_directed_advertisemnt: 0x01 /* !< Connectable directed advertising (ADV_DIRECT_IND) */,
    scannable_advertising: 0x02 /* !< Scannable undirected advertising (ADV_SCAN_IND) */,
    non_connectable_advertising: 0x03 /* !< Non connectable undirected advertising (ADV_NONCONN_IND) */,
    scan_response: 0x04 /* !< Scan Response (SCAN_RSP) */,
    extended_advertising: 0x05 /* !< Extended advertisement or its scan response (obnizOS >= 8.0.0) */,
  };

  _CommandCharacteristicsProperties = {
    broadcast: 0x01,
    read: 0x02,
    write_without_response: 0x04,
    write: 0x08,
    notify: 0x10,
    indicate: 0x20,
    auth: 0x40,
    extended_properties: 0x80,
  };

  _commandResults = {
    success: 0,
    failed: 1,
  };

  _securityAuthValues = {
    0x01: 'bonding',
    0x04: 'mitm',
    0x08: 'secure_connection',
  };
  _securityEncryotionLevels = {
    none: 0x01,
    encryption: 0x02,
    mitm: 0x03,
  };

  _securityKeyTypes = {
    0x01: 'ltk',
    0x02: 'irk',
    0x04: 'csrk',
  };

  hciCommand = new WSCommandBleHci(this);

  private _funcList: {
    [key: number]: (objToSend: any, payload?: any) => void;
  };

  constructor() {
    super();

    const funcList: {
      [key: number]: (objToSend: any, payload?: any) => void;
    } = {};
    funcList[this._CommandScanResults] = this.notifyFromBinaryScanResponse.bind(
      this
    );
    funcList[this._CommandConnect] = this.notifyFromBinaryConnect.bind(this);
    funcList[this._CommandServices] = this.notifyFromBinaryServices.bind(this);
    funcList[
      this._CommandCharacteristics
    ] = this.notifyFromBinaryChacateristics.bind(this);
    funcList[
      this._CommandWriteCharacteristics
    ] = this.notifyFromBinaryWriteChacateristics.bind(this);
    funcList[
      this._CommandReadCharacteristics
    ] = this.notifyFromBinaryReadChacateristics.bind(this);
    funcList[
      this._CommandRegisterNotifyCharacteristic
    ] = this.notifyFromBinaryRegisterNotifyChacateristic.bind(this);
    funcList[
      this._CommandUnregisterNotifyCharacteristic
    ] = this.notifyFromBinaryUnregisterNotifyChacateristic.bind(this);
    funcList[
      this._CommandNotifyCharacteristic
    ] = this.notifyFromBinaryNotifyChacateristic.bind(this);
    funcList[this._CommandDescriptors] = this.notifyFromBinaryDescriptors.bind(
      this
    );
    funcList[
      this._CommandWriteDescriptor
    ] = this.notifyFromBinaryWriteDescriptor.bind(this);
    funcList[
      this._CommandReadDescriptor
    ] = this.notifyFromBinaryReadDescriptor.bind(this);

    for (const [command, event] of [
      [this._CommandStartAdv, 'advertisement_start_result'],
      [this._CommandStopAdv, 'advertisement_stop_result'],
      [this._CommandServerStartPeripheral, 'set_services_result'],
    ] as const) {
      funcList[command] = (obj, payload) => {
        if (payload?.length === 1) {
          this._addRowForPath(obj, 'ble.peripheral.' + event, payload[0]);
        }
      };
    }
    funcList[
      this._CommandServerNotifyConnect
    ] = this.notifyFromBinaryServerConnectionState.bind(this);
    funcList[
      this._CommandServerReadCharavteristicValue
    ] = this.notifyFromBinaryServerReadCharavteristicValue.bind(this);
    funcList[
      this._CommandServerWriteCharavteristicValue
    ] = this.notifyFromBinaryServerWriteCharavteristicValue.bind(this);
    funcList[
      this._CommandServerNotifyReadCharavteristicValue
    ] = this.notifyFromBinaryServerNotifyReadCharavteristicValue.bind(this);
    funcList[
      this._CommandServerNotifyWriteCharavteristicValue
    ] = this.notifyFromBinaryServerNotifyWriteCharavteristicValue.bind(this);
    funcList[
      this._CommandServerReadDescriptorValue
    ] = this.notifyFromBinaryServerReadDescriptorValue.bind(this);
    funcList[
      this._CommandServerWriteDescriptorValue
    ] = this.notifyFromBinaryServerWriteDescriptorValue.bind(this);
    funcList[
      this._CommandServerNotifyReadDescriptorValue
    ] = this.notifyFromBinaryServerNotifyReadDescriptorValue.bind(this);
    funcList[
      this._CommandServerNotifyWriteDescriptorValue
    ] = this.notifyFromBinaryServerNotifyWriteDescriptorValue.bind(this);

    funcList[this._CommandPairing] = this.notifyFromBinaryPairing.bind(this);
    funcList[this._CommandPasskey] = this.notifyFromBinaryPasskey.bind(this);
    funcList[this._CommandBondGet] = this.notifyFromBinaryBondGet.bind(this);
    funcList[this._CommandBondSet] = (obj, payload) =>
      this.notifyFromBinaryBondStatus(obj, payload, 'set_bond_result');
    funcList[this._CommandBondDelete] = (obj, payload) =>
      this.notifyFromBinaryBondStatus(obj, payload, 'delete_bond_result');

    funcList[this.COMMAND_FUNC_ID_ERROR] = this.notifyFromBinaryError.bind(
      this
    );

    Object.assign(funcList, this.hciCommand.notifyFunctionList());
    this._funcList = funcList;
  }

  /* CENTRAL   */

  public centralScanStart(params: any) {
    const scan = params.scan;
    const duration = scan.duration === undefined ? 30 : scan.duration;
    const packet: number[] = JsonBinaryConverter.intToBinary(duration);
    // obnizOS >= 8.0.0 (NimBLE): options and device filters follow the scan mode.
    const withOptions =
      scan.duplicate !== undefined ||
      scan.compact !== undefined ||
      scan.extended !== undefined ||
      scan.phy_1m !== undefined ||
      scan.phy_coded !== undefined ||
      scan.filters !== undefined;
    if (scan.active !== undefined || withOptions) {
      packet.push(scan.active === false ? 0 : 1);
    }
    if (withOptions) {
      // bit2: extended advertisements too, received on LE 1M and LE Coded
      // unless bit3 (not on LE 1M) or bit4 (not on LE Coded) is set.
      packet.push(
        (scan.duplicate ? 0x01 : 0) |
          (scan.compact ? 0x02 : 0) |
          (scan.extended ? 0x04 : 0) |
          (scan.phy_1m === false ? 0x08 : 0) |
          (scan.phy_coded === false ? 0x10 : 0)
      );
    }
    if (scan.filters !== undefined) {
      packet.push(scan.filters.length);
      for (const filter of scan.filters) {
        const bytes: number[] =
          filter.address !== undefined
            ? JsonBinaryConverter.hexToBinary(filter.address, {
                endianness: 'little',
              })
            : filter.data;
        packet.push(
          filter.address !== undefined ? 0 : 1,
          bytes.length,
          ...bytes
        );
      }
    }
    this.sendCommand(this._CommandStartScan, Uint8Array.from(packet));
  }

  public centralScanStop(params: any) {
    this.sendCommand(this._CommandStopScan, null);
  }

  public centralConnect(params: any) {
    const schema: any = [
      {
        path: 'connect.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      { path: null, length: 1, type: 'char', default: false }, // const val
    ];
    const {
      address_type,
      mtu_exchange,
      passkey_input,
      phy_coded,
      phy_1m,
    } = params.connect;
    const withOptions =
      mtu_exchange !== undefined ||
      passkey_input !== undefined ||
      phy_coded !== undefined ||
      phy_1m !== undefined;
    // Keep address-only requests at seven bytes. NimBLE always supplies
    // address_type, even on firmware that does not support options.
    if (address_type !== undefined || withOptions) {
      schema.push({
        path: 'connect.address_type',
        length: 1,
        type: 'enum',
        enum: this._CommandScanResultsDeviceAddress,
        default: 'public',
      });
    }
    let buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    if (withOptions) {
      // options: bit0 = do not exchange the ATT MTU,
      //          bit1 = a passkey can be entered for this peer,
      //          bit2 = the peer may advertise on LE Coded,
      //          bit3 = the peer does not advertise on LE 1M
      buf = Uint8Array.from([
        ...buf,
        (mtu_exchange === false ? 0x01 : 0) |
          (passkey_input ? 0x02 : 0) |
          (phy_coded ? 0x04 : 0) |
          (phy_1m === false ? 0x08 : 0),
      ]);
    }
    this.sendCommand(this._CommandConnect, buf);
  }

  /* CENTRAL SECURITY (obnizOS >= 8.0.0) */

  private _addressBytes(address: string): number[] {
    return JsonBinaryConverter.hexToBinary(address, { endianness: 'little' });
  }

  private _bondAddress(bond: any): number[] {
    return [
      ...this._addressBytes(bond.address),
      bond.address_type === 'random' ? 1 : 0,
    ];
  }

  public centralPairing(params: any) {
    const pairing = params.pairing;
    this.sendCommand(
      this._CommandPairing,
      Uint8Array.from([
        ...this._addressBytes(pairing.address),
        pairing.io_capability === 'keyboard' ? 1 : 0,
      ])
    );
  }

  public centralPasskey(params: any) {
    const value = params.passkey.passkey;
    this.sendCommand(
      this._CommandPasskey,
      Uint8Array.from([
        ...this._addressBytes(params.passkey.address),
        value & 0xff,
        (value >> 8) & 0xff,
        (value >> 16) & 0xff,
        (value >> 24) & 0xff,
      ])
    );
  }

  public centralBondGet(params: any) {
    this.sendCommand(
      this._CommandBondGet,
      Uint8Array.from(this._bondAddress(params.get_bond))
    );
  }

  public centralBondSet(params: any) {
    const bond = params.set_bond;
    this.sendCommand(
      this._CommandBondSet,
      Uint8Array.from([
        ...this._bondAddress(bond),
        bond.key_size === undefined ? 16 : bond.key_size,
        (bond.authenticated ? 0x01 : 0) | (bond.secure_connection ? 0x02 : 0),
        (bond.ediv || 0) & 0xff,
        ((bond.ediv || 0) >> 8) & 0xff,
        ...(bond.rand || [0, 0, 0, 0, 0, 0, 0, 0]),
        ...bond.ltk,
      ])
    );
  }

  public centralBondDelete(params: any) {
    this.sendCommand(
      this._CommandBondDelete,
      Uint8Array.from(this._bondAddress(params.delete_bond))
    );
  }

  public centralDisconnect(params: any) {
    const schema: any = [
      {
        path: 'disconnect.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      { path: null, length: 1, type: 'char', default: true }, // const val
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandConnect, buf);
  }

  public centralServiceGet(params: any) {
    const schema: any = [
      {
        path: 'get_services.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServices, buf);
  }

  public centralCharacteristicGet(params: any) {
    const schema: any = [
      {
        path: 'get_characteristics.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'get_characteristics.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandCharacteristics, buf);
  }

  public centralCharacteristicRead(params: any) {
    const schema: any = [
      {
        path: 'read_characteristic.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'read_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'read_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandReadCharacteristics, buf);
  }

  public centralCharacteristicWrite(params: any) {
    const schema: any = [
      {
        path: 'write_characteristic.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'write_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'write_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'write_characteristic.needResponse',
        length: 1,
        type: 'char',
        default: 1,
      },
      { path: 'write_characteristic.data', length: null, type: 'dataArray' },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandWriteCharacteristics, buf);
  }

  public centralCharacteristicRegisterNotify(params: any) {
    const schema: any = [
      {
        path: 'register_notify_characteristic.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'register_notify_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'register_notify_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandRegisterNotifyCharacteristic, buf);
  }

  public centralCharacteristicUnregisterNotify(params: any) {
    const schema: any = [
      {
        path: 'unregister_notify_characteristic.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'unregister_notify_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'unregister_notify_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandUnregisterNotifyCharacteristic, buf);
  }

  public centralDescriptorGet(params: any) {
    const schema: any = [
      {
        path: 'get_descriptors.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'get_descriptors.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'get_descriptors.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandDescriptors, buf);
  }

  public centralDescriptorRead(params: any) {
    const schema: any = [
      {
        path: 'read_descriptor.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'read_descriptor.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'read_descriptor.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'read_descriptor.descriptor_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandReadDescriptor, buf);
  }

  public centralDescriptorWrite(params: any) {
    const schema: any = [
      {
        path: 'write_descriptor.address',
        length: 6,
        type: 'hex',
        required: true,
        endianness: 'little',
      },
      {
        path: 'write_descriptor.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'write_descriptor.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'write_descriptor.descriptor_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'write_descriptor.needResponse',
        length: 1,
        type: 'char',
        default: 1,
      },
      { path: 'write_descriptor.data', length: null, type: 'dataArray' },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandWriteDescriptor, buf);
  }

  /* PERIPHERAL   */

  public peripheralAdvertisementStart(params: any) {
    this.sendCommand(
      this._CommandSetAdvData,
      new Uint8Array(params.advertisement.adv_data)
    );

    if (params.advertisement.scan_resp) {
      this.sendCommand(
        this._CommandSetScanRespData,
        new Uint8Array(params.advertisement.scan_resp)
      );
    }

    this.sendCommand(this._CommandStartAdv, null);
  }

  public peripheralAdvertisementStop(params: any) {
    this.sendCommand(this._CommandStopAdv, null);
  }

  public setServices(params: any) {
    const services: any[] = params.set_services;
    // Descriptors are sent only when there are any: obnizOS 8.0.0-beta.7 and
    // earlier know the table without them.
    const withDescriptors = services.some((service) =>
      (service.characteristics || []).some(
        (characteristic: any) => characteristic.descriptors?.length
      )
    );
    const descriptorPermissions: Record<string, number> = {
      read: 0x01,
      read_encrypted: 0x02,
      read_encrypted_mitm: 0x04,
      write: 0x10,
      write_encrypted: 0x20,
      write_encrypted_mitm: 0x40,
    };
    let descriptorCount = 0;
    const packet: number[] = [services.length | (withDescriptors ? 0x80 : 0)];
    for (const service of services) {
      const characteristics = service.characteristics || [];
      packet.push(
        ...JsonBinaryConverter.uuidToBinary(service.uuid),
        characteristics.length
      );
      for (const characteristic of characteristics) {
        const properties = characteristic.properties || ['read', 'write'];
        const permissions = gattPermissionBits(
          properties,
          characteristic.permissions
        );
        const flags = properties.reduce(
          (mask: number, name: string) =>
            mask |
            ((this._CommandCharacteristicsProperties as Record<string, number>)[
              name
            ] || 0),
          0
        );
        const value: number[] = characteristic.data || [];
        packet.push(
          ...JsonBinaryConverter.uuidToBinary(characteristic.uuid),
          permissions,
          0,
          flags,
          value.length & 0xff,
          value.length >> 8,
          ...value
        );
        if (!withDescriptors) {
          continue;
        }
        const descriptors: any[] = characteristic.descriptors || [];
        descriptorCount += descriptors.length;
        if (descriptorCount > 16) {
          throw new Error('The GATT server supports up to 16 descriptors.');
        }
        packet.push(descriptors.length);
        for (const descriptor of descriptors) {
          const short = String(descriptor.uuid)
            .toLowerCase()
            .replace(/[^0-9a-f]/g, '')
            .replace(/^0000([0-9a-f]{4})00001000800000805f9b34fb$/, '$1');
          if (short === '2902') {
            throw new Error(
              'The 2902 descriptor is added by obnizOS for notify and indicate.'
            );
          }
          const access = (descriptor.permissions || ['read', 'write']).reduce(
            (mask: number, name: string) => {
              if (descriptorPermissions[name] === undefined) {
                throw new Error(
                  `GATT descriptor permission ${name} is unsupported.`
                );
              }
              return mask | descriptorPermissions[name];
            },
            0
          );
          const data: number[] = descriptor.data || [];
          packet.push(
            ...JsonBinaryConverter.uuidToBinary(descriptor.uuid),
            access,
            data.length & 0xff,
            data.length >> 8,
            ...data
          );
        }
      }
    }
    this.sendCommand(
      this._CommandServerStartPeripheral,
      Uint8Array.from(packet)
    );
  }

  public peripheralServiceStart(params: any) {
    const val: any = params.peripheral;
    const propFlags: any = {
      0x01: 'broadcast',
      0x02: 'read',
      0x04: 'write_without_response',
      0x08: 'write',
      0x10: 'notify',
      0x20: 'indiate',
      0x40: 'auth',
      0x80: 'ext_prop',
    };

    const permissionFlags: any = {
      0x001: 'read',
      0x002: 'read_encrypted',
      0x004: 'read_encrypted_mitm',
      0x010: 'write',
      0x020: 'write_encrypted',
      0x040: 'write_encrypted_mitm',
      0x080: 'write_signed',
      0x100: 'write_signed_mitm',
    };
    const schema: any = {
      service: {
        command: this._CommandServerAddService,
        schema: [{ path: 'uuid', length: 18, type: 'uuid', required: true }],
      },
      characteristic: {
        command: this._CommandServerAddCharacteristic,
        schema: [
          { path: 'service_uuid', length: 18, type: 'uuid', required: true },
          { path: 'uuid', length: 18, type: 'uuid', required: true },
          {
            path: 'permissions',
            length: 2,
            type: 'flag',
            default: ['write', 'read'],
            flags: permissionFlags,
          },
          {
            path: 'properties',
            length: 1,
            type: 'flag',
            default: ['write', 'read'],
            flags: propFlags,
          },
          { path: 'data', type: 'dataArray' },
        ],
      },
      descriptor: {
        command: this._CommandServerAddDescriptor,
        schema: [
          { path: 'service_uuid', length: 18, type: 'uuid', required: true },
          {
            path: 'characteristic_uuid',
            length: 18,
            type: 'uuid',
            required: true,
          },
          { path: 'uuid', length: 18, type: 'uuid', required: true },
          {
            path: 'permissions',
            length: 2,
            type: 'flag',
            default: ['write', 'read'],
            flags: permissionFlags,
          },
          { path: 'data', type: 'dataArray' },
        ],
      },
      startService: {
        command: this._CommandServerStartStopService,
        schema: [
          { path: 'uuid', length: 18, type: 'uuid', required: true },
          { path: null, length: 1, type: 'char', default: 0 }, // const val
        ],
      },
    };

    const sendBufs: any = [];
    const startServiceBufs: any = [];
    let buf: any;
    for (const serviceIndex in val.services) {
      const service: any = val.services[serviceIndex];
      buf = JsonBinaryConverter.createSendBuffer(
        schema.service.schema,
        service
      );
      if (buf.length === 0) {
        return;
      }
      sendBufs.push({ command: schema.service.command, buffer: buf });

      buf = JsonBinaryConverter.createSendBuffer(
        schema.startService.schema,
        service
      );
      startServiceBufs.push({
        command: schema.startService.command,
        buffer: buf,
      });

      for (const charaIndex in service.characteristics) {
        const chara: any = service.characteristics[charaIndex];
        chara.service_uuid = service.uuid;
        buf = JsonBinaryConverter.createSendBuffer(
          schema.characteristic.schema,
          chara
        );
        if (buf.length === 0) {
          return;
        }
        sendBufs.push({
          command: schema.characteristic.command,
          buffer: buf,
        });

        for (const descIndex in chara.descriptors) {
          const desc: any = chara.descriptors[descIndex];
          desc.service_uuid = service.uuid;
          desc.characteristic_uuid = chara.uuid;
          buf = JsonBinaryConverter.createSendBuffer(
            schema.descriptor.schema,
            desc
          );
          if (buf.length === 0) {
            return;
          }
          sendBufs.push({ command: schema.descriptor.command, buffer: buf });
        }
      }
    }
    for (const index in sendBufs) {
      this.sendCommand(sendBufs[index].command, sendBufs[index].buffer);
    }
    for (const index in startServiceBufs) {
      this.sendCommand(
        startServiceBufs[index].command,
        startServiceBufs[index].buffer
      );
    }
  }

  public peripheralServiceStop(params: any) {
    const schema: any = [
      {
        path: 'peripheral.stop_service.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      { path: null, length: 1, type: 'char', default: 1 }, // const val
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerStartStopService, buf);
  }

  public peripheralServiceStopAll() {
    this.sendCommand(this._CommandServerStartPeripheral, new Uint8Array([1]));
  }

  public peripheralCharacteristicRead(params: any) {
    const schema: any = [
      {
        path: 'peripheral.read_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.read_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerReadCharavteristicValue, buf);
  }

  public peripheralCharacteristicWrite(params: any) {
    const schema: any = [
      {
        path: 'peripheral.write_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.write_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      { path: 'peripheral.write_characteristic.data', type: 'dataArray' },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerWriteCharavteristicValue, buf);
  }

  public peripheralCharacteristicNotify(params: any) {
    const schema: any = [
      {
        path: 'peripheral.notify_characteristic.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.notify_characteristic.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerNotifyCharavteristic, buf);
  }

  public peripheralDescriptorRead(params: any) {
    const schema: any = [
      {
        path: 'peripheral.read_descriptor.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.read_descriptor.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.read_descriptor.descriptor_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerReadDescriptorValue, buf);
  }

  public peripheralDescriptorWrite(params: any) {
    const schema: any = [
      {
        path: 'peripheral.write_descriptor.service_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.write_descriptor.characteristic_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      {
        path: 'peripheral.write_descriptor.descriptor_uuid',
        length: 18,
        type: 'uuid',
        required: true,
      },
      { path: 'peripheral.write_descriptor.data', type: 'dataArray' },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandServerWriteDescriptorValue, buf);
  }

  public securityAuth(params: any) {
    const schema: any = [
      {
        path: 'security.auth',
        type: 'flag',
        length: 1,
        required: true,
        flags: this._securityAuthValues,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandSecuritySetAuth, buf);
  }

  public securityIndicateLevel(params: any) {
    const schema: any = [
      {
        path: 'security.indicate_security_level',
        type: 'char',
        length: 1,
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandSecuritySetEncryptionLevel, buf);
  }

  public securityKeyType(params: any) {
    const schema: any = [
      {
        path: 'security.key.type',
        type: 'flag',
        length: 1,
        required: true,
        flags: this._securityKeyTypes,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandSecuritySetEnableKeyTypes, buf);
  }

  public securityKeySize(params: any) {
    const schema: any = [
      {
        path: 'security.key.max_size',
        type: 'char',
        length: 1,
        required: true,
      },
    ];
    const buf: any = JsonBinaryConverter.createSendBuffer(schema, params);
    this.sendCommand(this._CommandSecuritySetKeyMaxSize, buf);
  }

  public clearBondingDevicesList(params: any) {
    const buf: any = new Uint8Array([]); // noting to send
    this.sendCommand(this._CommandSecurityClearBondingDevices, buf);
  }

  public parseFromJson(json: any) {
    const module: any = json.ble;
    if (module === undefined) {
      return;
    }
    const schemaData: any = [
      {
        uri: '/request/ble/peripheral/set_services',
        onValid: this.setServices,
      },
      {
        uri: '/request/ble/initialize',
        onValid: () => this.sendCommand(41, null),
      },
      {
        uri: '/request/ble/deinitialize',
        onValid: () => this.sendCommand(42, null),
      },
      {
        uri: '/request/ble/central/scan_start',
        onValid: this.centralScanStart,
      },
      { uri: '/request/ble/central/scan_stop', onValid: this.centralScanStop },
      { uri: '/request/ble/central/connect', onValid: this.centralConnect },
      {
        uri: '/request/ble/central/disconnect',
        onValid: this.centralDisconnect,
      },
      {
        uri: '/request/ble/central/service_get',
        onValid: this.centralServiceGet,
      },
      {
        uri: '/request/ble/central/characteristic_get',
        onValid: this.centralCharacteristicGet,
      },
      {
        uri: '/request/ble/central/characteristic_read',
        onValid: this.centralCharacteristicRead,
      },
      {
        uri: '/request/ble/central/characteristic_write',
        onValid: this.centralCharacteristicWrite,
      },
      {
        uri: '/request/ble/central/characteristic_register_notify',
        onValid: this.centralCharacteristicRegisterNotify,
      },
      {
        uri: '/request/ble/central/characteristic_unregister_notify',
        onValid: this.centralCharacteristicUnregisterNotify,
      },
      {
        uri: '/request/ble/central/descriptor_get',
        onValid: this.centralDescriptorGet,
      },
      {
        uri: '/request/ble/central/descriptor_read',
        onValid: this.centralDescriptorRead,
      },
      {
        uri: '/request/ble/central/descriptor_write',
        onValid: this.centralDescriptorWrite,
      },
      { uri: '/request/ble/central/pairing', onValid: this.centralPairing },
      { uri: '/request/ble/central/passkey', onValid: this.centralPasskey },
      { uri: '/request/ble/central/bond_get', onValid: this.centralBondGet },
      { uri: '/request/ble/central/bond_set', onValid: this.centralBondSet },
      {
        uri: '/request/ble/central/bond_delete',
        onValid: this.centralBondDelete,
      },
      {
        uri: '/request/ble/peripheral/advertisement_start',
        onValid: this.peripheralAdvertisementStart,
      },
      {
        uri: '/request/ble/peripheral/advertisement_stop',
        onValid: this.peripheralAdvertisementStop,
      },
      {
        uri: '/request/ble/peripheral/service_start',
        onValid: this.peripheralServiceStart,
      },
      {
        uri: '/request/ble/peripheral/service_stop',
        onValid: this.peripheralServiceStop,
      },
      {
        uri: '/request/ble/peripheral/service_stop_all',
        onValid: this.peripheralServiceStopAll,
      },
      {
        uri: '/request/ble/peripheral/characteristic_read',
        onValid: this.peripheralCharacteristicRead,
      },
      {
        uri: '/request/ble/peripheral/characteristic_write',
        onValid: this.peripheralCharacteristicWrite,
      },
      {
        uri: '/request/ble/peripheral/characteristic_notify',
        onValid: this.peripheralCharacteristicNotify,
      },
      {
        uri: '/request/ble/peripheral/descriptor_read',
        onValid: this.peripheralDescriptorRead,
      },
      {
        uri: '/request/ble/peripheral/descriptor_write',
        onValid: this.peripheralDescriptorWrite,
      },
      {
        uri: '/request/ble/security/auth',
        onValid: this.securityAuth,
      },
      {
        uri: '/request/ble/security/indicate_security_level',
        onValid: this.securityIndicateLevel,
      },
      {
        uri: '/request/ble/security/key_type',
        onValid: this.securityKeyType,
      },
      {
        uri: '/request/ble/security/key_max_size',
        onValid: this.securityKeySize,
      },
      {
        uri: '/request/ble/security/devices_clear',
        onValid: this.clearBondingDevicesList,
      },
    ];

    schemaData.push(...this.hciCommand.schemaData());
    const res = this.validateCommandSchema(schemaData, module, 'ble');
    if (res.valid === 0) {
      if (res.invalidButLike.length > 0) {
        throw new Error(res.invalidButLike[0].message);
      } else {
        throw new this.WSCommandNotFoundError(`[ble]unknown command`);
      }
    }
  }

  public notifyFromBinary(objToSend: any, func: number, payload: Uint8Array) {
    if (this._funcList[func]) {
      this._funcList[func](objToSend, payload);
    }
  }

  public notifyFromBinaryScanResponse(objToSend: any, payload?: any) {
    if (
      payload.byteLength >= this._ScanResultExtendedHeaderLength &&
      payload[0] === this._CommandScanResultsEvet.discovery_result &&
      payload[9] === this._CommandScanResultsBleEvent.extended_advertising
    ) {
      // extended advertisement (obnizOS >= 8.0.0, asked for with scan.extended)
      const header = this._ScanResultExtendedHeaderLength;
      const length = payload[16] | (payload[17] << 8);
      const data = Array.from(
        payload.slice(header, header + length)
      ) as number[];
      const properties = payload[11];
      const isScanResponse = (properties & 0x08) !== 0;
      const phys = ['none', '1m', '2m', 'coded'];
      const txPower = (payload[15] << 24) >> 24;
      this._addRowForPath(objToSend, 'ble.scan_result', {
        address: JsonBinaryConverter.hexFromBinary(payload.slice(1, 7), {
          endianness: 'little',
        }),
        device_type: JsonBinaryConverter.keyForVal(
          this._CommandScanResultsDevice,
          payload[7]
        ),
        address_type: JsonBinaryConverter.keyForVal(
          this._CommandScanResultsDeviceAddress,
          payload[8]
        ),
        ble_event_type: 'extended_advertising',
        rssi: (payload[10] << 24) >> 24,
        adv_data: isScanResponse ? [] : data,
        flag: 0,
        scan_resp: isScanResponse ? data : [],
        extended: {
          connectable: (properties & 0x01) !== 0,
          scannable: (properties & 0x02) !== 0,
          directed: (properties & 0x04) !== 0,
          scan_response: isScanResponse,
          primary_phy: phys[payload[12]] ?? 'none',
          secondary_phy: phys[payload[13]] ?? 'none',
          sid: payload[14] === 0xff ? null : payload[14],
          tx_power: txPower === 127 ? null : txPower,
        },
      });
      return;
    }
    if (
      payload.byteLength >= 12 &&
      payload.byteLength < this._ScanResultLegacyLength
    ) {
      // compact form (obnizOS >= 8.0.0, asked for with scan.compact)
      if (payload[0] !== this._CommandScanResultsEvet.discovery_result) {
        return;
      }
      const data = Array.from(
        payload.slice(12, 12 + Math.min(payload[11], 31))
      ) as number[];
      const isScanResponse =
        payload[9] === this._CommandScanResultsBleEvent.scan_response;
      this._addRowForPath(objToSend, 'ble.scan_result', {
        address: JsonBinaryConverter.hexFromBinary(payload.slice(1, 7), {
          endianness: 'little',
        }),
        device_type: JsonBinaryConverter.keyForVal(
          this._CommandScanResultsDevice,
          payload[7]
        ),
        address_type: JsonBinaryConverter.keyForVal(
          this._CommandScanResultsDeviceAddress,
          payload[8]
        ),
        ble_event_type: JsonBinaryConverter.keyForVal(
          this._CommandScanResultsBleEvent,
          payload[9]
        ),
        rssi: (payload[10] << 24) >> 24,
        adv_data: isScanResponse ? [] : data,
        flag: 0,
        scan_resp: isScanResponse ? data : [],
      });
      return;
    }
    if (payload.byteLength > 1) {
      const schema: any = [
        {
          name: 'event_type',
          type: 'enum',
          length: 1,
          enum: this._CommandScanResultsEvet,
        },
        { name: 'address', type: 'hex', length: 6, endianness: 'little' },
        {
          name: 'device_type',
          type: 'enum',
          length: 1,
          enum: this._CommandScanResultsDevice,
        },
        {
          name: 'address_type',
          type: 'enum',
          length: 1,
          enum: this._CommandScanResultsDeviceAddress,
        },
        {
          name: 'ble_event_type',
          type: 'enum',
          length: 1,
          enum: this._CommandScanResultsBleEvent,
        },
        { name: 'rssi', type: 'signed number', length: 4 },
        { name: 'adv_data', type: 'dataArray', length: 31 * 2 },
        { name: 'flag', type: 'number', length: 4 },
        { name: 'num_response', type: 'number', length: 4 },
        { name: 'advertise_length', type: 'number', length: 1 },
        { name: 'scan_response_length', type: 'number', length: 1 },
      ];

      const results: any = JsonBinaryConverter.convertFromBinaryToJson(
        schema,
        payload
      );

      if (results.rssi < -128 || results.rssi > 127) {
        // obnizOS 8.0.0 beta sends rssi as little endian int32.
        const raw = payload.slice(10, 14);
        results.rssi =
          (raw[0] | (raw[1] << 8) | (raw[2] << 16) | (raw[3] << 24)) >> 0;
      }
      results.scan_resp = results.adv_data.slice(
        results.advertise_length,
        results.advertise_length + results.scan_response_length
      );
      results.adv_data = results.adv_data.slice(0, results.advertise_length);

      delete results.num_response;
      delete results.advertise_length;
      delete results.scan_response_length;
      delete results.advertise_data;

      if (
        results.event_type === 'inquiry_result' ||
        // obnizOS 8.0.0 beta (NimBLE) reports results as discovery_result
        results.event_type === 'discovery_result'
      ) {
        delete results.event_type;
        this._addRowForPath(objToSend, 'ble.scan_result', results);
      } else if (
        results.event_type === 'inquiry_complete' ||
        results.event_type === 'discovery_cmoplete'
      ) {
        this._addRowForPath(objToSend, 'ble.scan_result_finish', true);
      }
    }
  }

  public notifyFromBinaryConnect(objToSend: any, payload?: any) {
    if (payload.length === 7 || payload.length === 9) {
      const schema: any = [
        { name: 'address', type: 'hex', length: 6, endianness: 'little' },
        {
          name: 'status',
          type: 'enum',
          length: 1,
          enum: { connected: 0, disconnected: 1 },
        },
      ];

      const results: any = JsonBinaryConverter.convertFromBinaryToJson(
        schema,
        payload.slice(0, 7)
      );
      if (payload.length === 9 && results.status === 'connected') {
        // ATT MTU after the exchange (obnizOS >= 8.0.0)
        results.mtu = payload[7] | (payload[8] << 8);
      }
      this._addRowForPath(objToSend, 'ble.status_update', results);
    }
  }

  private _addressFromBinary(payload: any): string {
    return JsonBinaryConverter.hexFromBinary(payload.slice(0, 6), {
      endianness: 'little',
    });
  }

  public notifyFromBinaryPairing(objToSend: any, payload?: any) {
    if (!payload || payload.length < 7) {
      return;
    }
    const flags = payload.length > 7 ? payload[7] : 0;
    this._addRowForPath(objToSend, 'ble.pairing_result', {
      address: this._addressFromBinary(payload),
      result: payload[6] === 0 ? 'success' : 'failed',
      status: payload[6],
      encrypted: !!(flags & 0x01),
      authenticated: !!(flags & 0x02),
      bonded: !!(flags & 0x04),
      key_size: payload.length > 8 ? payload[8] : 0,
    });
  }

  public notifyFromBinaryPasskey(objToSend: any, payload?: any) {
    if (!payload || payload.length < 7) {
      return;
    }
    this._addRowForPath(objToSend, 'ble.passkey_request', {
      address: this._addressFromBinary(payload),
      action: payload[6] === 1 ? 'input' : 'unknown',
    });
  }

  public notifyFromBinaryBondGet(objToSend: any, payload?: any) {
    if (!payload || payload.length < 7) {
      return;
    }
    const results: any = {
      address: this._addressFromBinary(payload),
      result: payload[6] === 0 ? 'success' : 'failed',
      status: payload[6],
    };
    if (payload[6] === 0 && payload.length >= 35) {
      results.key_size = payload[7];
      results.authenticated = !!(payload[8] & 0x01);
      results.secure_connection = !!(payload[8] & 0x02);
      results.ediv = payload[9] | (payload[10] << 8);
      results.rand = Array.from(payload.slice(11, 19));
      results.ltk = Array.from(payload.slice(19, 35));
    } else if (payload[6] === 0) {
      results.result = 'failed';
    }
    this._addRowForPath(objToSend, 'ble.get_bond_result', results);
  }

  public notifyFromBinaryBondStatus(
    objToSend: any,
    payload: any,
    event: string
  ) {
    if (!payload || payload.length < 7) {
      return;
    }
    this._addRowForPath(objToSend, 'ble.' + event, {
      address: this._addressFromBinary(payload),
      result: payload[6] === 0 ? 'success' : 'failed',
      status: payload[6],
    });
  }

  public notifyFromBinaryServices(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );

    if (results.service_uuid !== null) {
      this._addRowForPath(objToSend, 'ble.get_service_result', results);
    } else {
      delete results.service_uuid;
      this._addRowForPath(objToSend, 'ble.get_service_result_finish', results);
    }
  }

  public notifyFromBinaryChacateristics(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      {
        name: 'properties',
        type: 'enum',
        length: 1,
        enum: this._CommandCharacteristicsProperties,
        flags: true,
      },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );

    if (results.characteristic_uuid !== null) {
      this._addRowForPath(objToSend, 'ble.get_characteristic_result', results);
    } else {
      delete results.characteristic_uuid;
      delete results.properties;
      this._addRowForPath(
        objToSend,
        'ble.get_characteristic_result_finish',
        results
      );
    }
  }

  public notifyFromBinaryReadChacateristics(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(objToSend, 'ble.read_characteristic_result', results);
  }

  public notifyFromBinaryWriteChacateristics(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(objToSend, 'ble.write_characteristic_result', results);
  }

  public notifyFromBinaryRegisterNotifyChacateristic(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(
      objToSend,
      'ble.register_notify_characteristic_result',
      results
    );
  }

  public notifyFromBinaryUnregisterNotifyChacateristic(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(
      objToSend,
      'ble.unregister_notify_characteristic_result',
      results
    );
  }

  public notifyFromBinaryNotifyChacateristic(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'is_notify', type: 'int', length: 1 },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.is_notify = results.is_notify === 1;
    this._addRowForPath(objToSend, 'ble.notify_characteristic', results);
  }

  public notifyFromBinaryDescriptors(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );

    if (results.descriptor_uuid !== null) {
      this._addRowForPath(objToSend, 'ble.get_descriptor_result', results);
    } else {
      delete results.descriptor_uuid;
      this._addRowForPath(
        objToSend,
        'ble.get_descriptor_result_finish',
        results
      );
    }
  }

  public notifyFromBinaryReadDescriptor(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(objToSend, 'ble.read_descriptor_result', results);
  }

  public notifyFromBinaryWriteDescriptor(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(objToSend, 'ble.write_descriptor_result', results);
  }

  public notifyFromBinaryServerConnectionState(objToSend: any, payload?: any) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      {
        name: 'status',
        type: 'enum',
        length: 1,
        enum: { connected: 1, disconnected: 0 },
      },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    this._addRowForPath(objToSend, 'ble.peripheral.connection_status', results);
  }

  public notifyFromBinaryServerWriteCharavteristicValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(
      objToSend,
      'ble.peripheral.write_characteristic_result',
      results
    );
  }

  public notifyFromBinaryServerReadCharavteristicValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result = 'success'; // always success
    this._addRowForPath(
      objToSend,
      'ble.peripheral.read_characteristic_result',
      results
    );
  }

  public notifyFromBinaryServerNotifyReadCharavteristicValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    this._addRowForPath(
      objToSend,
      'ble.peripheral.notify_read_characteristic',
      results
    );
  }

  public notifyFromBinaryServerNotifyWriteCharavteristicValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    this._addRowForPath(
      objToSend,
      'ble.peripheral.notify_write_characteristic',
      results
    );
  }

  public notifyFromBinaryServerReadDescriptorValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result = 'success'; // always success
    this._addRowForPath(
      objToSend,
      'ble.peripheral.read_descriptor_result',
      results
    );
  }

  public notifyFromBinaryServerWriteDescriptorValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'result', type: 'int', length: 1 },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    results.result =
      results.result === this._commandResults.success ? 'success' : 'failed';
    this._addRowForPath(
      objToSend,
      'ble.peripheral.write_descriptor_result',
      results
    );
  }

  public notifyFromBinaryServerNotifyReadDescriptorValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    this._addRowForPath(
      objToSend,
      'ble.peripheral.notify_read_descriptor',
      results
    );
  }

  public notifyFromBinaryServerNotifyWriteDescriptorValue(
    objToSend: any,
    payload?: any
  ) {
    const schema: any = [
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'data', type: 'dataArray', length: null },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );
    this._addRowForPath(
      objToSend,
      'ble.peripheral.notify_write_descriptor',
      results
    );
  }

  public notifyFromBinaryError(objToSend: any, payload?: any) {
    if (payload && payload.length === 3) {
      // generic wscommand error. obnizOS >= 8.0.0 (NimBLE) reports command rejection with this.
      const funcNames: { [key: number]: string } = {
        4: 'scan start',
        5: 'scan stop',
        7: 'connect/disconnect',
        8: 'get services',
        9: 'get characteristics',
        10: 'write characteristic',
        11: 'read characteristic',
        12: 'register notify',
        13: 'unregister notify',
        14: 'get descriptors',
        15: 'write descriptor',
        16: 'read descriptor',
        20: 'set services',
        25: 'write local characteristic',
        26: 'read local characteristic',
        29: 'write local descriptor',
        30: 'read local descriptor',
        41: 'BLE initialize',
        42: 'BLE deinitialize',
        43: 'hci write',
        45: 'hci advertisement filter',
        46: 'pairing',
        47: 'passkey',
        48: 'get bond',
        49: 'set bond',
        50: 'delete bond',
      };
      const functionCode = payload[2];
      this.envelopError(objToSend, 'ble', {
        module_error_code: payload[0],
        error_code: payload[1],
        function_code: functionCode,
        message: `obnizOS rejected ble command(${
          funcNames[functionCode] || `func=${functionCode}`
        }) error=${payload[1]}`,
      });
      return;
    }
    const schema: any = [
      { name: 'module_error_code', type: 'char', length: 1 },
      { name: 'error_code', type: 'char', length: 1 },
      { name: 'function_code', type: 'char', length: 1 },
      { name: 'address', type: 'hex', length: 6, endianness: 'little' },
      { name: 'service_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'characteristic_uuid', type: 'uuid', length: this.uuidLength },
      { name: 'descriptor_uuid', type: 'uuid', length: this.uuidLength },
    ];

    const results: any = JsonBinaryConverter.convertFromBinaryToJson(
      schema,
      payload
    );

    const errorMessage: any = {
      0x00: 'no error',
      0x01: 'device not connected',
      0x02: 'service not found',
      0x03: 'charavteristic not found',
      0x04: 'descriptor not found',
      0x05: 'no permission',
      0x06: 'device not found',
      0x07: 'ble is busy',
      0x08: 'service already running',
      0x09: 'security param are already set',
      0xff: 'error',
    };

    const functionMessage: any = {
      0: 'on setting advertisement data',
      1: 'on setting scan response data',
      2: 'on starting advertisement',
      3: 'on stopping advertisement',
      4: 'on starting scan',
      5: 'on stoping scan',
      6: '',
      7: 'on connecting device',
      8: 'on getting services',
      9: 'on getting characteristic',
      10: 'on writing characteristic',
      11: 'on reading characteristic',
      14: 'on getting descriptor',
      15: 'on writing descriptor',
      16: 'on reading descriptor',
      20: 'on start pheripheral',
      21: 'on notify connect',
      22: 'on adding service',
      23: 'on adding characteristic',
      24: 'on adding descriptor',
      25: 'on writing characteristic',
      26: 'on reading characteristic',
      27: 'on writing characteristic from remote',
      28: 'on reading characteristic from remote',
      29: 'on writing descriptor',
      30: 'on reading descriptor',
      31: 'on writing descriptor from remote',
      32: 'on reading descriptor from remote',
      33: 'on notify characteristic',
      34: 'on start/stop service',
      35: 'on set security auth param',
      36: 'on set security encryption level param',
      37: 'on set security key type param',
      38: 'on set security key size param',
      39: 'on set security io capability',
      40: 'on clear bonding devices list',
    };

    results.message =
      errorMessage[results.error_code] +
      ' ' +
      functionMessage[results.function_code];

    this.envelopError(objToSend, 'ble', results);
  }

  public _addRowForPath(sendObj: any, path: any, row: any) {
    const keys: any = path.split('.');
    let target: any = sendObj;
    for (let index = 0; index < keys.length - 1; index++) {
      target[keys[index]] = target[keys[index]] || {};
      target = target[keys[index]];
    }
    target[keys[keys.length - 1]] = row;
  }
}
