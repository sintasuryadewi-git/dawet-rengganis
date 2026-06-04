export interface CoverageCity {
  id: string;
  name: string;
  districts: CoverageDistrict[];
}

export interface CoverageDistrict {
  id: string;
  name: string;
}

export const COVERAGE_CITIES: CoverageCity[] = [
  {
    id: '3578',
    name: 'Kota Surabaya',
    districts: [
      { id: '3578010', name: 'Karang Pilang' },
      { id: '3578020', name: 'Jambangan' },
      { id: '3578030', name: 'Gayungan' },
      { id: '3578040', name: 'Wonocolo' },
      { id: '3578050', name: 'Tenggilis Mejoyo' },
      { id: '3578060', name: 'Gunung Anyar' },
      { id: '3578070', name: 'Rungkut' },
      { id: '3578080', name: 'Sukolilo' },
      { id: '3578090', name: 'Mulyorejo' },
      { id: '3578100', name: 'Gubeng' },
      { id: '3578110', name: 'Wonokromo' },
      { id: '3578120', name: 'Dukuh Pakis' },
      { id: '3578130', name: 'Wiyung' },
      { id: '3578140', name: 'Lakarsantri' },
      { id: '3578141', name: 'Sambikerep' },
      { id: '3578150', name: 'Tandes' },
      { id: '3578160', name: 'Suko Manunggal' },
      { id: '3578170', name: 'Sawahan' },
      { id: '3578180', name: 'Tegalsari' },
      { id: '3578190', name: 'Genteng' },
      { id: '3578200', name: 'Tambaksari' },
      { id: '3578210', name: 'Kenjeran' },
      { id: '3578211', name: 'Bulak' },
      { id: '3578220', name: 'Simokerto' },
      { id: '3578230', name: 'Semampir' },
      { id: '3578240', name: 'Pabean Cantian' },
      { id: '3578250', name: 'Bubutan' },
      { id: '3578260', name: 'Krembangan' },
      { id: '3578270', name: 'Asemrowo' },
      { id: '3578280', name: 'Benowo' },
      { id: '3578281', name: 'Pakal' },
    ]
  },
  {
    id: '3515',
    name: 'Kabupaten Sidoarjo',
    districts: [
      { id: '3515010', name: 'Tarik' },
      { id: '3515020', name: 'Prambon' },
      { id: '3515030', name: 'Krembung' },
      { id: '3515040', name: 'Porong' },
      { id: '3515050', name: 'Jabon' },
      { id: '3515060', name: 'Tanggulangin' },
      { id: '3515070', name: 'Candi' },
      { id: '3515080', name: 'Tulangan' },
      { id: '3515090', name: 'Wonoayu' },
      { id: '3515100', name: 'Sukodono' },
      { id: '3515110', name: 'Sidoarjo' },
      { id: '3515120', name: 'Buduran' },
      { id: '3515130', name: 'Sedati' },
      { id: '3515140', name: 'Waru' },
      { id: '3515150', name: 'Gedangan' },
      { id: '3515160', name: 'Taman' },
      { id: '3515170', name: 'Krian' },
      { id: '3515180', name: 'Balong Bendo' },
    ]
  },
  {
    id: '3525',
    name: 'Kabupaten Gresik',
    districts: [
      { id: '3525010', name: 'Wringinanom' },
      { id: '3525020', name: 'Driyorejo' },
      { id: '3525030', name: 'Kedamean' },
      { id: '3525040', name: 'Menganti' },
      { id: '3525050', name: 'Cerme' },
      { id: '3525060', name: 'Benjeng' },
      { id: '3525070', name: 'Balongpanggang' },
      { id: '3525080', name: 'Duduksampeyan' },
      { id: '3525090', name: 'Kebomas' },
      { id: '3525100', name: 'Gresik' },
      { id: '3525110', name: 'Manyar' },
      { id: '3525120', name: 'Bungah' },
      { id: '3525130', name: 'Sidayu' },
      { id: '3525140', name: 'Dukun' },
      { id: '3525150', name: 'Panceng' },
      { id: '3525160', name: 'Ujungpangkah' },
      { id: '3525170', name: 'Sangkapura' },
      { id: '3525180', name: 'Tambak' },
    ]
  }
];
