# 出典とライセンスの一覧（SOURCES.md）

<!-- このファイルは scripts/build_sources_md.py が data/sources.json から作る。手で編集しない。 -->

CLAUDE.md のルール1（出典のない事実は入れない）とルール7（データの利用条件を守る）にもとづく台帳。
出典の中身は `data/sources.json` に書き、各データは出典IDで指す（CLAUDE.md 5.6）。
見つからなかったデータは `data/TODO.md` に書く。

## 一覧

| ID | 機関名 | ライセンス | 規約の確認 | 再配布 | 使うデータ |
| --- | --- | --- | --- | --- | --- |
| `jp-stat-labour-force-survey` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.unemployment_rate` |
| `jp-mhlw-monthly-labour-survey` | 厚生労働省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.nominal_wage_index` |
| `jp-boj-time-series-api` | 日本銀行 | 日本銀行 時系列統計データ検索サイト API 利用規約、サイトのご利用上の留意点 | 確認済み | 不可 | `jp.basic_discount_rate` |
| `jp-boj-prime-rate` | 日本銀行 | 日本銀行ホームページ「著作権・免責事項」 | 確認済み | 不可 | `jp.short_term_prime_rate` |
| `jp-jhf-kouko-base-rate` | 住宅金融支援機構 | 住宅金融支援機構「サイトのご利用にあたって」（2. 著作権について） | 確認済み | 不可 | `jp.housing_finance_agency_base_rate` |
| `jp-mof-jgb-interest-rates` | 財務省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.jgb_10y_yield` |
| `jp-mof-trade-statistics` | 財務省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.export_share_cn`、`jp.export_share_de`、`jp.export_share_kr`、`jp.export_share_us` |
| `jp-mlit-land-price-public-notice` | 国土交通省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.residential_land_price` |
| `jp-mlit-housing-starts` | 国土交通省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.housing_starts`、`jp.residential_building_cost_non_wood`、`jp.residential_building_cost_wood` |
| `jp-mlit-website` | 国土交通省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-12-1978-narita-airport`、`jp-12-1997-aqualine`、`jp-1962-new-industrial-cities-law`、`jp-1964-kinki-factory-limits-law`、`jp-2000-large-store-law-abolished`、`jp-2002-factory-limits-abolished`、`jp-23-2005-chubu-airport`、`jp-27100-1933-midosuji-line`、`jp-27100-1964-midosuji-line-shin-osaka`、`jp-27205-1970-midosuji-line-esaka`、`jp-28-1998-akashi-kaikyo-bridge`、`jp-33-1988-seto-ohashi`、`jp-43100-1953-flood`、`jp.housing_loan_deduction` |
| `worldbank-wdi` | World Bank（世界銀行） | CC BY 4.0（World Bank Terms of Use for Datasets の追加条件つき） | 確認済み | 可 | `cn.aging_rate`、`cn.cpi`、`cn.internet_users`、`cn.mobile_subscriptions`、`cn.population`、`cn.real_gdp`、`cn.total_fertility_rate`、`cn.unemployment_rate`、`cn.working_age_share`、`comparisons/lead_lag.json`、`de.aging_rate`、`de.cpi`、`de.internet_users`、`de.mobile_subscriptions`、`de.population`、`de.real_gdp`、`de.total_fertility_rate`、`de.unemployment_rate`、`de.working_age_share`、`jp.aging_rate`、`jp.cpi`、`jp.export_share_cn`、`jp.export_share_de`、`jp.export_share_kr`、`jp.export_share_us`、`jp.internet_users`、`jp.mobile_subscriptions`、`jp.population`、`jp.total_fertility_rate`、`jp.usd_jpy`、`jp.working_age_share`、`kr.aging_rate`、`kr.cpi`、`kr.internet_users`、`kr.mobile_subscriptions`、`kr.population`、`kr.real_gdp`、`kr.total_fertility_rate`、`kr.unemployment_rate`、`kr.working_age_share`、`us-jp.aging_rate`、`us-jp.internet_users`、`us-jp.mobile_subscriptions`、`us-jp.total_fertility_rate`、`us-jp.working_age_share`、`us.aging_rate`、`us.internet_users`、`us.mobile_subscriptions`、`us.population`、`us.real_gdp`、`us.total_fertility_rate`、`us.working_age_share` |
| `us-frb-h15` | Board of Governors of the Federal Reserve System（連邦準備制度理事会） | パブリックドメイン（FRB のウェブサイトの免責事項・著作権の案内） | 確認済み | 可 | `us.federal_funds_rate`、`us.treasury_10y_yield` |
| `us-bls` | U.S. Bureau of Labor Statistics（米国労働統計局） | 要確認（BLS の API 利用規約と著作権の案内） | 要確認 | 不明（置かない） | `us.cpi`、`us.unemployment_rate` |
| `us-fhfa-hpi` | U.S. Federal Housing Finance Agency（米国連邦住宅金融庁） | 要確認（FHFA のデータ利用条件） | 要確認 | 不明（置かない） | `us.house_price_index` |
| `jp-mext-school-basic-survey` | 文部科学省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.high_school_enrollment_rate`、`jp.university_enrollment_rate`、`us-jp.university_enrollment` |
| `jp-stat-census` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp-01100.aging_rate`、`jp-01100.child_population_share`、`jp-01100.households`、`jp-01100.influence_limits`、`jp-01100.main_households_apartment_11f_plus`、`jp-01100.main_households_apartment_1_2f`、`jp-01100.main_households_apartment_3_5f`、`jp-01100.main_households_apartment_6_10f`、`jp-01100.main_households_detached`、`jp-01100.main_households_row`、`jp-01100.population`、`jp-01100.working_age_share`、`jp-01202.aging_rate`、`jp-01202.child_population_share`、`jp-01202.households`、`jp-01202.influence_limits`、`jp-01202.main_households_apartment_11f_plus`、`jp-01202.main_households_apartment_1_2f`、`jp-01202.main_households_apartment_3_5f`、`jp-01202.main_households_apartment_6_10f`、`jp-01202.main_households_detached`、`jp-01202.main_households_row`、`jp-01202.population`、`jp-01202.working_age_share`、`jp-01204.aging_rate`、`jp-01204.child_population_share`、`jp-01204.households`、`jp-01204.influence_limits`、`jp-01204.main_households_apartment_11f_plus`、`jp-01204.main_households_apartment_1_2f`、`jp-01204.main_households_apartment_3_5f`、`jp-01204.main_households_apartment_6_10f`、`jp-01204.main_households_detached`、`jp-01204.main_households_row`、`jp-01204.population`、`jp-01204.working_age_share`、`jp-04100.aging_rate`、`jp-04100.child_population_share`、`jp-04100.households`、`jp-04100.influence_limits`、`jp-04100.main_households_apartment_11f_plus`、`jp-04100.main_households_apartment_1_2f`、`jp-04100.main_households_apartment_3_5f`、`jp-04100.main_households_apartment_6_10f`、`jp-04100.main_households_detached`、`jp-04100.main_households_row`、`jp-04100.population`、`jp-04100.working_age_share`、`jp-08201.aging_rate`、`jp-08201.child_population_share`、`jp-08201.households`、`jp-08201.influence_limits`、`jp-08201.main_households_apartment_11f_plus`、`jp-08201.main_households_apartment_1_2f`、`jp-08201.main_households_apartment_3_5f`、`jp-08201.main_households_apartment_6_10f`、`jp-08201.main_households_detached`、`jp-08201.main_households_row`、`jp-08201.population`、`jp-08201.working_age_share`、`jp-09201.aging_rate`、`jp-09201.child_population_share`、`jp-09201.households`、`jp-09201.influence_limits`、`jp-09201.main_households_apartment_11f_plus`、`jp-09201.main_households_apartment_1_2f`、`jp-09201.main_households_apartment_3_5f`、`jp-09201.main_households_apartment_6_10f`、`jp-09201.main_households_detached`、`jp-09201.main_households_row`、`jp-09201.population`、`jp-09201.working_age_share`、`jp-10201.aging_rate`、`jp-10201.child_population_share`、`jp-10201.households`、`jp-10201.influence_limits`、`jp-10201.main_households_apartment_11f_plus`、`jp-10201.main_households_apartment_1_2f`、`jp-10201.main_households_apartment_3_5f`、`jp-10201.main_households_apartment_6_10f`、`jp-10201.main_households_detached`、`jp-10201.main_households_row`、`jp-10201.population`、`jp-10201.working_age_share`、`jp-11100.aging_rate`、`jp-11100.child_population_share`、`jp-11100.households`、`jp-11100.influence_limits`、`jp-11100.main_households_apartment_11f_plus`、`jp-11100.main_households_apartment_1_2f`、`jp-11100.main_households_apartment_3_5f`、`jp-11100.main_households_apartment_6_10f`、`jp-11100.main_households_detached`、`jp-11100.main_households_row`、`jp-11100.population`、`jp-11100.working_age_share`、`jp-12100.aging_rate`、`jp-12100.child_population_share`、`jp-12100.households`、`jp-12100.influence_limits`、`jp-12100.main_households_apartment_11f_plus`、`jp-12100.main_households_apartment_1_2f`、`jp-12100.main_households_apartment_3_5f`、`jp-12100.main_households_apartment_6_10f`、`jp-12100.main_households_detached`、`jp-12100.main_households_row`、`jp-12100.population`、`jp-12100.working_age_share`、`jp-13104.aging_rate`、`jp-13104.child_population_share`、`jp-13104.households`、`jp-13104.influence_limits`、`jp-13104.main_households_apartment_11f_plus`、`jp-13104.main_households_apartment_1_2f`、`jp-13104.main_households_apartment_3_5f`、`jp-13104.main_households_apartment_6_10f`、`jp-13104.main_households_detached`、`jp-13104.main_households_row`、`jp-13104.population`、`jp-13104.working_age_share`、`jp-13108.aging_rate`、`jp-13108.child_population_share`、`jp-13108.households`、`jp-13108.influence_limits`、`jp-13108.main_households_apartment_11f_plus`、`jp-13108.main_households_apartment_1_2f`、`jp-13108.main_households_apartment_3_5f`、`jp-13108.main_households_apartment_6_10f`、`jp-13108.main_households_detached`、`jp-13108.main_households_row`、`jp-13108.population`、`jp-13108.working_age_share`、`jp-13112.aging_rate`、`jp-13112.child_population_share`、`jp-13112.households`、`jp-13112.influence_limits`、`jp-13112.main_households_apartment_11f_plus`、`jp-13112.main_households_apartment_1_2f`、`jp-13112.main_households_apartment_3_5f`、`jp-13112.main_households_apartment_6_10f`、`jp-13112.main_households_detached`、`jp-13112.main_households_row`、`jp-13112.population`、`jp-13112.working_age_share`、`jp-14100.aging_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.influence_limits`、`jp-14100.main_households_apartment_11f_plus`、`jp-14100.main_households_apartment_1_2f`、`jp-14100.main_households_apartment_3_5f`、`jp-14100.main_households_apartment_6_10f`、`jp-14100.main_households_detached`、`jp-14100.main_households_row`、`jp-14100.population`、`jp-14100.working_age_share`、`jp-14130.aging_rate`、`jp-14130.child_population_share`、`jp-14130.households`、`jp-14130.influence_limits`、`jp-14130.main_households_apartment_11f_plus`、`jp-14130.main_households_apartment_1_2f`、`jp-14130.main_households_apartment_3_5f`、`jp-14130.main_households_apartment_6_10f`、`jp-14130.main_households_detached`、`jp-14130.main_households_row`、`jp-14130.population`、`jp-14130.working_age_share`、`jp-14150.aging_rate`、`jp-14150.child_population_share`、`jp-14150.households`、`jp-14150.influence_limits`、`jp-14150.main_households_apartment_11f_plus`、`jp-14150.main_households_apartment_1_2f`、`jp-14150.main_households_apartment_3_5f`、`jp-14150.main_households_apartment_6_10f`、`jp-14150.main_households_detached`、`jp-14150.main_households_row`、`jp-14150.population`、`jp-14150.working_age_share`、`jp-15100.aging_rate`、`jp-15100.child_population_share`、`jp-15100.households`、`jp-15100.influence_limits`、`jp-15100.main_households_apartment_11f_plus`、`jp-15100.main_households_apartment_1_2f`、`jp-15100.main_households_apartment_3_5f`、`jp-15100.main_households_apartment_6_10f`、`jp-15100.main_households_detached`、`jp-15100.main_households_row`、`jp-15100.population`、`jp-15100.working_age_share`、`jp-22100.aging_rate`、`jp-22100.child_population_share`、`jp-22100.households`、`jp-22100.influence_limits`、`jp-22100.main_households_apartment_11f_plus`、`jp-22100.main_households_apartment_1_2f`、`jp-22100.main_households_apartment_3_5f`、`jp-22100.main_households_apartment_6_10f`、`jp-22100.main_households_detached`、`jp-22100.main_households_row`、`jp-22100.population`、`jp-22100.working_age_share`、`jp-22130.aging_rate`、`jp-22130.child_population_share`、`jp-22130.households`、`jp-22130.influence_limits`、`jp-22130.main_households_apartment_11f_plus`、`jp-22130.main_households_apartment_1_2f`、`jp-22130.main_households_apartment_3_5f`、`jp-22130.main_households_apartment_6_10f`、`jp-22130.main_households_detached`、`jp-22130.main_households_row`、`jp-22130.population`、`jp-22130.working_age_share`、`jp-23100.aging_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.influence_limits`、`jp-23100.main_households_apartment_11f_plus`、`jp-23100.main_households_apartment_1_2f`、`jp-23100.main_households_apartment_3_5f`、`jp-23100.main_households_apartment_6_10f`、`jp-23100.main_households_detached`、`jp-23100.main_households_row`、`jp-23100.population`、`jp-23100.working_age_share`、`jp-25201.aging_rate`、`jp-25201.child_population_share`、`jp-25201.households`、`jp-25201.influence_limits`、`jp-25201.main_households_apartment_11f_plus`、`jp-25201.main_households_apartment_1_2f`、`jp-25201.main_households_apartment_3_5f`、`jp-25201.main_households_apartment_6_10f`、`jp-25201.main_households_detached`、`jp-25201.main_households_row`、`jp-25201.population`、`jp-25201.working_age_share`、`jp-26100.aging_rate`、`jp-26100.child_population_share`、`jp-26100.influence_limits`、`jp-26100.main_households_apartment_11f_plus`、`jp-26100.main_households_apartment_1_2f`、`jp-26100.main_households_apartment_3_5f`、`jp-26100.main_households_apartment_6_10f`、`jp-26100.main_households_detached`、`jp-26100.main_households_row`、`jp-26100.working_age_share`、`jp-26204.aging_rate`、`jp-26204.child_population_share`、`jp-26204.households`、`jp-26204.influence_limits`、`jp-26204.main_households_apartment_11f_plus`、`jp-26204.main_households_apartment_1_2f`、`jp-26204.main_households_apartment_3_5f`、`jp-26204.main_households_apartment_6_10f`、`jp-26204.main_households_detached`、`jp-26204.main_households_row`、`jp-26204.population`、`jp-26204.working_age_share`、`jp-26206.aging_rate`、`jp-26206.child_population_share`、`jp-26206.households`、`jp-26206.influence_limits`、`jp-26206.main_households_apartment_11f_plus`、`jp-26206.main_households_apartment_1_2f`、`jp-26206.main_households_apartment_3_5f`、`jp-26206.main_households_apartment_6_10f`、`jp-26206.main_households_detached`、`jp-26206.main_households_row`、`jp-26206.population`、`jp-26206.working_age_share`、`jp-26207.aging_rate`、`jp-26207.child_population_share`、`jp-26207.households`、`jp-26207.influence_limits`、`jp-26207.main_households_apartment_11f_plus`、`jp-26207.main_households_apartment_1_2f`、`jp-26207.main_households_apartment_3_5f`、`jp-26207.main_households_apartment_6_10f`、`jp-26207.main_households_detached`、`jp-26207.main_households_row`、`jp-26207.population`、`jp-26207.working_age_share`、`jp-26208.aging_rate`、`jp-26208.child_population_share`、`jp-26208.households`、`jp-26208.influence_limits`、`jp-26208.main_households_apartment_11f_plus`、`jp-26208.main_households_apartment_1_2f`、`jp-26208.main_households_apartment_3_5f`、`jp-26208.main_households_apartment_6_10f`、`jp-26208.main_households_detached`、`jp-26208.main_households_row`、`jp-26208.population`、`jp-26208.working_age_share`、`jp-26209.aging_rate`、`jp-26209.child_population_share`、`jp-26209.households`、`jp-26209.influence_limits`、`jp-26209.main_households_apartment_11f_plus`、`jp-26209.main_households_apartment_1_2f`、`jp-26209.main_households_apartment_3_5f`、`jp-26209.main_households_apartment_6_10f`、`jp-26209.main_households_detached`、`jp-26209.main_households_row`、`jp-26209.population`、`jp-26209.working_age_share`、`jp-26210.aging_rate`、`jp-26210.child_population_share`、`jp-26210.households`、`jp-26210.influence_limits`、`jp-26210.main_households_apartment_11f_plus`、`jp-26210.main_households_apartment_1_2f`、`jp-26210.main_households_apartment_3_5f`、`jp-26210.main_households_apartment_6_10f`、`jp-26210.main_households_detached`、`jp-26210.main_households_row`、`jp-26210.population`、`jp-26210.working_age_share`、`jp-26211.aging_rate`、`jp-26211.child_population_share`、`jp-26211.households`、`jp-26211.influence_limits`、`jp-26211.main_households_apartment_11f_plus`、`jp-26211.main_households_apartment_1_2f`、`jp-26211.main_households_apartment_3_5f`、`jp-26211.main_households_apartment_6_10f`、`jp-26211.main_households_detached`、`jp-26211.main_households_row`、`jp-26211.population`、`jp-26211.working_age_share`、`jp-27100.aging_rate`、`jp-27100.child_population_share`、`jp-27100.influence_limits`、`jp-27100.main_households_apartment_11f_plus`、`jp-27100.main_households_apartment_1_2f`、`jp-27100.main_households_apartment_3_5f`、`jp-27100.main_households_apartment_6_10f`、`jp-27100.main_households_detached`、`jp-27100.main_households_row`、`jp-27100.working_age_share`、`jp-27140.aging_rate`、`jp-27140.child_population_share`、`jp-27140.households`、`jp-27140.influence_limits`、`jp-27140.main_households_apartment_11f_plus`、`jp-27140.main_households_apartment_1_2f`、`jp-27140.main_households_apartment_3_5f`、`jp-27140.main_households_apartment_6_10f`、`jp-27140.main_households_detached`、`jp-27140.main_households_row`、`jp-27140.population`、`jp-27140.working_age_share`、`jp-27203.aging_rate`、`jp-27203.child_population_share`、`jp-27203.households`、`jp-27203.influence_limits`、`jp-27203.main_households_apartment_11f_plus`、`jp-27203.main_households_apartment_1_2f`、`jp-27203.main_households_apartment_3_5f`、`jp-27203.main_households_apartment_6_10f`、`jp-27203.main_households_detached`、`jp-27203.main_households_row`、`jp-27203.population`、`jp-27203.working_age_share`、`jp-27204.aging_rate`、`jp-27204.child_population_share`、`jp-27204.households`、`jp-27204.influence_limits`、`jp-27204.main_households_apartment_11f_plus`、`jp-27204.main_households_apartment_1_2f`、`jp-27204.main_households_apartment_3_5f`、`jp-27204.main_households_apartment_6_10f`、`jp-27204.main_households_detached`、`jp-27204.main_households_row`、`jp-27204.population`、`jp-27204.working_age_share`、`jp-27205.aging_rate`、`jp-27205.child_population_share`、`jp-27205.households`、`jp-27205.influence_limits`、`jp-27205.main_households_apartment_11f_plus`、`jp-27205.main_households_apartment_1_2f`、`jp-27205.main_households_apartment_3_5f`、`jp-27205.main_households_apartment_6_10f`、`jp-27205.main_households_detached`、`jp-27205.main_households_row`、`jp-27205.population`、`jp-27205.working_age_share`、`jp-27207.aging_rate`、`jp-27207.child_population_share`、`jp-27207.households`、`jp-27207.influence_limits`、`jp-27207.main_households_apartment_11f_plus`、`jp-27207.main_households_apartment_1_2f`、`jp-27207.main_households_apartment_3_5f`、`jp-27207.main_households_apartment_6_10f`、`jp-27207.main_households_detached`、`jp-27207.main_households_row`、`jp-27207.population`、`jp-27207.working_age_share`、`jp-27211.aging_rate`、`jp-27211.child_population_share`、`jp-27211.households`、`jp-27211.influence_limits`、`jp-27211.main_households_apartment_11f_plus`、`jp-27211.main_households_apartment_1_2f`、`jp-27211.main_households_apartment_3_5f`、`jp-27211.main_households_apartment_6_10f`、`jp-27211.main_households_detached`、`jp-27211.main_households_row`、`jp-27211.population`、`jp-27211.working_age_share`、`jp-27220.aging_rate`、`jp-27220.child_population_share`、`jp-27220.households`、`jp-27220.influence_limits`、`jp-27220.main_households_apartment_11f_plus`、`jp-27220.main_households_apartment_1_2f`、`jp-27220.main_households_apartment_3_5f`、`jp-27220.main_households_apartment_6_10f`、`jp-27220.main_households_detached`、`jp-27220.main_households_row`、`jp-27220.population`、`jp-27220.working_age_share`、`jp-27224.aging_rate`、`jp-27224.child_population_share`、`jp-27224.households`、`jp-27224.influence_limits`、`jp-27224.main_households_apartment_11f_plus`、`jp-27224.main_households_apartment_1_2f`、`jp-27224.main_households_apartment_3_5f`、`jp-27224.main_households_apartment_6_10f`、`jp-27224.main_households_detached`、`jp-27224.main_households_row`、`jp-27224.population`、`jp-27224.working_age_share`、`jp-27301.aging_rate`、`jp-27301.child_population_share`、`jp-27301.households`、`jp-27301.influence_limits`、`jp-27301.main_households_apartment_11f_plus`、`jp-27301.main_households_apartment_1_2f`、`jp-27301.main_households_apartment_3_5f`、`jp-27301.main_households_apartment_6_10f`、`jp-27301.main_households_detached`、`jp-27301.main_households_row`、`jp-27301.population`、`jp-27301.working_age_share`、`jp-27321.aging_rate`、`jp-27321.child_population_share`、`jp-27321.households`、`jp-27321.influence_limits`、`jp-27321.main_households_apartment_11f_plus`、`jp-27321.main_households_apartment_1_2f`、`jp-27321.main_households_apartment_3_5f`、`jp-27321.main_households_apartment_6_10f`、`jp-27321.main_households_detached`、`jp-27321.main_households_row`、`jp-27321.population`、`jp-27321.working_age_share`、`jp-27322.aging_rate`、`jp-27322.child_population_share`、`jp-27322.households`、`jp-27322.influence_limits`、`jp-27322.main_households_apartment_11f_plus`、`jp-27322.main_households_apartment_1_2f`、`jp-27322.main_households_apartment_3_5f`、`jp-27322.main_households_apartment_6_10f`、`jp-27322.main_households_detached`、`jp-27322.main_households_row`、`jp-27322.population`、`jp-27322.working_age_share`、`jp-28100.aging_rate`、`jp-28100.child_population_share`、`jp-28100.influence_limits`、`jp-28100.main_households_apartment_11f_plus`、`jp-28100.main_households_apartment_1_2f`、`jp-28100.main_households_apartment_3_5f`、`jp-28100.main_households_apartment_6_10f`、`jp-28100.main_households_detached`、`jp-28100.main_households_row`、`jp-28100.working_age_share`、`jp-28202.aging_rate`、`jp-28202.child_population_share`、`jp-28202.influence_limits`、`jp-28202.main_households_apartment_11f_plus`、`jp-28202.main_households_apartment_1_2f`、`jp-28202.main_households_apartment_3_5f`、`jp-28202.main_households_apartment_6_10f`、`jp-28202.main_households_detached`、`jp-28202.main_households_row`、`jp-28202.population`、`jp-28202.working_age_share`、`jp-28204.aging_rate`、`jp-28204.child_population_share`、`jp-28204.influence_limits`、`jp-28204.main_households_apartment_11f_plus`、`jp-28204.main_households_apartment_1_2f`、`jp-28204.main_households_apartment_3_5f`、`jp-28204.main_households_apartment_6_10f`、`jp-28204.main_households_detached`、`jp-28204.main_households_row`、`jp-28204.population`、`jp-28204.working_age_share`、`jp-28206.aging_rate`、`jp-28206.child_population_share`、`jp-28206.influence_limits`、`jp-28206.main_households_apartment_11f_plus`、`jp-28206.main_households_apartment_1_2f`、`jp-28206.main_households_apartment_3_5f`、`jp-28206.main_households_apartment_6_10f`、`jp-28206.main_households_detached`、`jp-28206.main_households_row`、`jp-28206.population`、`jp-28206.working_age_share`、`jp-28207.aging_rate`、`jp-28207.child_population_share`、`jp-28207.influence_limits`、`jp-28207.main_households_apartment_11f_plus`、`jp-28207.main_households_apartment_1_2f`、`jp-28207.main_households_apartment_3_5f`、`jp-28207.main_households_apartment_6_10f`、`jp-28207.main_households_detached`、`jp-28207.main_households_row`、`jp-28207.population`、`jp-28207.working_age_share`、`jp-28214.aging_rate`、`jp-28214.child_population_share`、`jp-28214.influence_limits`、`jp-28214.main_households_apartment_11f_plus`、`jp-28214.main_households_apartment_1_2f`、`jp-28214.main_households_apartment_3_5f`、`jp-28214.main_households_apartment_6_10f`、`jp-28214.main_households_detached`、`jp-28214.main_households_row`、`jp-28214.working_age_share`、`jp-28217.aging_rate`、`jp-28217.child_population_share`、`jp-28217.influence_limits`、`jp-28217.main_households_apartment_11f_plus`、`jp-28217.main_households_apartment_1_2f`、`jp-28217.main_households_apartment_3_5f`、`jp-28217.main_households_apartment_6_10f`、`jp-28217.main_households_detached`、`jp-28217.main_households_row`、`jp-28217.population`、`jp-28217.working_age_share`、`jp-28219.aging_rate`、`jp-28219.child_population_share`、`jp-28219.influence_limits`、`jp-28219.main_households_apartment_11f_plus`、`jp-28219.main_households_apartment_1_2f`、`jp-28219.main_households_apartment_3_5f`、`jp-28219.main_households_apartment_6_10f`、`jp-28219.main_households_detached`、`jp-28219.main_households_row`、`jp-28219.population`、`jp-28219.working_age_share`、`jp-28301.aging_rate`、`jp-28301.child_population_share`、`jp-28301.influence_limits`、`jp-28301.main_households_apartment_11f_plus`、`jp-28301.main_households_apartment_1_2f`、`jp-28301.main_households_apartment_3_5f`、`jp-28301.main_households_apartment_6_10f`、`jp-28301.main_households_detached`、`jp-28301.main_households_row`、`jp-28301.population`、`jp-28301.working_age_share`、`jp-29201.aging_rate`、`jp-29201.child_population_share`、`jp-29201.households`、`jp-29201.influence_limits`、`jp-29201.main_households_apartment_11f_plus`、`jp-29201.main_households_apartment_1_2f`、`jp-29201.main_households_apartment_3_5f`、`jp-29201.main_households_apartment_6_10f`、`jp-29201.main_households_detached`、`jp-29201.main_households_row`、`jp-29201.population`、`jp-29201.working_age_share`、`jp-30201.aging_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.influence_limits`、`jp-30201.main_households_apartment_11f_plus`、`jp-30201.main_households_apartment_1_2f`、`jp-30201.main_households_apartment_3_5f`、`jp-30201.main_households_apartment_6_10f`、`jp-30201.main_households_detached`、`jp-30201.main_households_row`、`jp-30201.population`、`jp-30201.working_age_share`、`jp-33100.aging_rate`、`jp-33100.child_population_share`、`jp-33100.households`、`jp-33100.influence_limits`、`jp-33100.main_households_apartment_11f_plus`、`jp-33100.main_households_apartment_1_2f`、`jp-33100.main_households_apartment_3_5f`、`jp-33100.main_households_apartment_6_10f`、`jp-33100.main_households_detached`、`jp-33100.main_households_row`、`jp-33100.population`、`jp-33100.working_age_share`、`jp-34100.aging_rate`、`jp-34100.child_population_share`、`jp-34100.households`、`jp-34100.influence_limits`、`jp-34100.main_households_apartment_11f_plus`、`jp-34100.main_households_apartment_1_2f`、`jp-34100.main_households_apartment_3_5f`、`jp-34100.main_households_apartment_6_10f`、`jp-34100.main_households_detached`、`jp-34100.main_households_row`、`jp-34100.population`、`jp-34100.working_age_share`、`jp-40100.aging_rate`、`jp-40100.child_population_share`、`jp-40100.households`、`jp-40100.influence_limits`、`jp-40100.main_households_apartment_11f_plus`、`jp-40100.main_households_apartment_1_2f`、`jp-40100.main_households_apartment_3_5f`、`jp-40100.main_households_apartment_6_10f`、`jp-40100.main_households_detached`、`jp-40100.main_households_row`、`jp-40100.population`、`jp-40100.working_age_share`、`jp-40130.aging_rate`、`jp-40130.child_population_share`、`jp-40130.households`、`jp-40130.influence_limits`、`jp-40130.main_households_apartment_11f_plus`、`jp-40130.main_households_apartment_1_2f`、`jp-40130.main_households_apartment_3_5f`、`jp-40130.main_households_apartment_6_10f`、`jp-40130.main_households_detached`、`jp-40130.main_households_row`、`jp-40130.population`、`jp-40130.working_age_share`、`jp-40203.aging_rate`、`jp-40203.child_population_share`、`jp-40203.households`、`jp-40203.influence_limits`、`jp-40203.main_households_apartment_11f_plus`、`jp-40203.main_households_apartment_1_2f`、`jp-40203.main_households_apartment_3_5f`、`jp-40203.main_households_apartment_6_10f`、`jp-40203.main_households_detached`、`jp-40203.main_households_row`、`jp-40203.population`、`jp-40203.working_age_share`、`jp-43100.aging_rate`、`jp-43100.child_population_share`、`jp-43100.households`、`jp-43100.influence_limits`、`jp-43100.main_households_apartment_11f_plus`、`jp-43100.main_households_apartment_1_2f`、`jp-43100.main_households_apartment_3_5f`、`jp-43100.main_households_apartment_6_10f`、`jp-43100.main_households_detached`、`jp-43100.main_households_row`、`jp-43100.population`、`jp-43100.working_age_share`、`jp-43216.aging_rate`、`jp-43216.child_population_share`、`jp-43216.households`、`jp-43216.influence_limits`、`jp-43216.main_households_apartment_11f_plus`、`jp-43216.main_households_apartment_1_2f`、`jp-43216.main_households_apartment_3_5f`、`jp-43216.main_households_apartment_6_10f`、`jp-43216.main_households_detached`、`jp-43216.main_households_row`、`jp-43216.population`、`jp-43216.working_age_share`、`jp-43403.aging_rate`、`jp-43403.child_population_share`、`jp-43403.households`、`jp-43403.influence_limits`、`jp-43403.main_households_apartment_11f_plus`、`jp-43403.main_households_apartment_1_2f`、`jp-43403.main_households_apartment_3_5f`、`jp-43403.main_households_apartment_6_10f`、`jp-43403.main_households_detached`、`jp-43403.main_households_row`、`jp-43403.population`、`jp-43403.working_age_share`、`jp-43404.aging_rate`、`jp-43404.child_population_share`、`jp-43404.households`、`jp-43404.influence_limits`、`jp-43404.main_households_apartment_11f_plus`、`jp-43404.main_households_apartment_1_2f`、`jp-43404.main_households_apartment_3_5f`、`jp-43404.main_households_apartment_6_10f`、`jp-43404.main_households_detached`、`jp-43404.main_households_row`、`jp-43404.population`、`jp-43404.working_age_share`、`jp-47201.aging_rate`、`jp-47201.child_population_share`、`jp-47201.households`、`jp-47201.influence_limits`、`jp-47201.main_households_apartment_11f_plus`、`jp-47201.main_households_apartment_1_2f`、`jp-47201.main_households_apartment_3_5f`、`jp-47201.main_households_apartment_6_10f`、`jp-47201.main_households_detached`、`jp-47201.main_households_row`、`jp-47201.population`、`jp-47201.working_age_share`、`jp-47211.aging_rate`、`jp-47211.child_population_share`、`jp-47211.households`、`jp-47211.influence_limits`、`jp-47211.main_households_apartment_11f_plus`、`jp-47211.main_households_apartment_1_2f`、`jp-47211.main_households_apartment_3_5f`、`jp-47211.main_households_apartment_6_10f`、`jp-47211.main_households_detached`、`jp-47211.main_households_row`、`jp-47211.population`、`jp-47211.working_age_share`、`jp.education_by_age_1990`、`jp.one_person_household_share`、`us-jp.one_person_household_share` |
| `jp-stat-dashboard` | 総務省統計局 | 公共データ利用規約（第1.0版）（PDL1.0）（統計ダッシュボード利用規約） | 確認済み | 可 | `jp-01100.aging_rate`、`jp-01100.census_unemployment_rate`、`jp-01100.child_population_share`、`jp-01100.households`、`jp-01100.manufacturing_workers`、`jp-01100.retail_sales_since_2012`、`jp-01100.secondary_industry_share`、`jp-01100.working_age_share`、`jp-01202.aging_rate`、`jp-01202.census_unemployment_rate`、`jp-01202.child_population_share`、`jp-01202.households`、`jp-01202.manufacturing_workers`、`jp-01202.retail_sales_since_2012`、`jp-01202.secondary_industry_share`、`jp-01202.working_age_share`、`jp-01204.aging_rate`、`jp-01204.census_unemployment_rate`、`jp-01204.child_population_share`、`jp-01204.households`、`jp-01204.manufacturing_workers`、`jp-01204.retail_sales_since_2012`、`jp-01204.secondary_industry_share`、`jp-01204.working_age_share`、`jp-04100.aging_rate`、`jp-04100.census_unemployment_rate`、`jp-04100.child_population_share`、`jp-04100.households`、`jp-04100.manufacturing_workers`、`jp-04100.retail_sales_since_2012`、`jp-04100.secondary_industry_share`、`jp-04100.working_age_share`、`jp-08201.aging_rate`、`jp-08201.census_unemployment_rate`、`jp-08201.child_population_share`、`jp-08201.households`、`jp-08201.manufacturing_workers`、`jp-08201.retail_sales_since_2012`、`jp-08201.secondary_industry_share`、`jp-08201.working_age_share`、`jp-09201.aging_rate`、`jp-09201.census_unemployment_rate`、`jp-09201.child_population_share`、`jp-09201.households`、`jp-09201.manufacturing_workers`、`jp-09201.retail_sales_since_2012`、`jp-09201.secondary_industry_share`、`jp-09201.working_age_share`、`jp-10201.aging_rate`、`jp-10201.census_unemployment_rate`、`jp-10201.child_population_share`、`jp-10201.households`、`jp-10201.manufacturing_workers`、`jp-10201.retail_sales_since_2012`、`jp-10201.secondary_industry_share`、`jp-10201.working_age_share`、`jp-11100.aging_rate`、`jp-11100.census_unemployment_rate`、`jp-11100.child_population_share`、`jp-11100.households`、`jp-11100.manufacturing_workers`、`jp-11100.retail_sales_since_2012`、`jp-11100.secondary_industry_share`、`jp-11100.working_age_share`、`jp-12100.aging_rate`、`jp-12100.census_unemployment_rate`、`jp-12100.child_population_share`、`jp-12100.households`、`jp-12100.manufacturing_workers`、`jp-12100.retail_sales_since_2012`、`jp-12100.secondary_industry_share`、`jp-12100.working_age_share`、`jp-13104.aging_rate`、`jp-13104.census_unemployment_rate`、`jp-13104.child_population_share`、`jp-13104.households`、`jp-13104.manufacturing_workers`、`jp-13104.retail_sales_since_2012`、`jp-13104.secondary_industry_share`、`jp-13104.working_age_share`、`jp-13108.aging_rate`、`jp-13108.census_unemployment_rate`、`jp-13108.child_population_share`、`jp-13108.households`、`jp-13108.manufacturing_workers`、`jp-13108.retail_sales_since_2012`、`jp-13108.secondary_industry_share`、`jp-13108.working_age_share`、`jp-13112.aging_rate`、`jp-13112.census_unemployment_rate`、`jp-13112.child_population_share`、`jp-13112.households`、`jp-13112.manufacturing_workers`、`jp-13112.retail_sales_since_2012`、`jp-13112.secondary_industry_share`、`jp-13112.working_age_share`、`jp-14100.aging_rate`、`jp-14100.census_unemployment_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.manufacturing_workers`、`jp-14100.retail_sales_since_2012`、`jp-14100.secondary_industry_share`、`jp-14100.working_age_share`、`jp-14130.aging_rate`、`jp-14130.census_unemployment_rate`、`jp-14130.child_population_share`、`jp-14130.households`、`jp-14130.manufacturing_workers`、`jp-14130.retail_sales_since_2012`、`jp-14130.secondary_industry_share`、`jp-14130.working_age_share`、`jp-14150.aging_rate`、`jp-14150.census_unemployment_rate`、`jp-14150.child_population_share`、`jp-14150.households`、`jp-14150.manufacturing_workers`、`jp-14150.retail_sales_since_2012`、`jp-14150.secondary_industry_share`、`jp-14150.working_age_share`、`jp-15100.aging_rate`、`jp-15100.census_unemployment_rate`、`jp-15100.child_population_share`、`jp-15100.households`、`jp-15100.manufacturing_workers`、`jp-15100.retail_sales_since_2012`、`jp-15100.secondary_industry_share`、`jp-15100.working_age_share`、`jp-22100.aging_rate`、`jp-22100.census_unemployment_rate`、`jp-22100.child_population_share`、`jp-22100.households`、`jp-22100.manufacturing_workers`、`jp-22100.retail_sales_since_2012`、`jp-22100.secondary_industry_share`、`jp-22100.working_age_share`、`jp-22130.aging_rate`、`jp-22130.census_unemployment_rate`、`jp-22130.child_population_share`、`jp-22130.households`、`jp-22130.manufacturing_workers`、`jp-22130.retail_sales_since_2012`、`jp-22130.secondary_industry_share`、`jp-22130.working_age_share`、`jp-23100.aging_rate`、`jp-23100.census_unemployment_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.manufacturing_workers`、`jp-23100.retail_sales_since_2012`、`jp-23100.secondary_industry_share`、`jp-23100.working_age_share`、`jp-25201.aging_rate`、`jp-25201.census_unemployment_rate`、`jp-25201.child_population_share`、`jp-25201.households`、`jp-25201.manufacturing_workers`、`jp-25201.retail_sales_since_2012`、`jp-25201.secondary_industry_share`、`jp-25201.working_age_share`、`jp-26100.aging_rate`、`jp-26100.census_unemployment_rate`、`jp-26100.child_population_share`、`jp-26100.manufacturing_workers`、`jp-26100.retail_sales_since_2012`、`jp-26100.secondary_industry_share`、`jp-26100.working_age_share`、`jp-26204.aging_rate`、`jp-26204.census_unemployment_rate`、`jp-26204.child_population_share`、`jp-26204.households`、`jp-26204.manufacturing_workers`、`jp-26204.retail_sales_since_2012`、`jp-26204.secondary_industry_share`、`jp-26204.working_age_share`、`jp-26206.aging_rate`、`jp-26206.census_unemployment_rate`、`jp-26206.child_population_share`、`jp-26206.households`、`jp-26206.manufacturing_workers`、`jp-26206.retail_sales_since_2012`、`jp-26206.secondary_industry_share`、`jp-26206.working_age_share`、`jp-26207.aging_rate`、`jp-26207.census_unemployment_rate`、`jp-26207.child_population_share`、`jp-26207.households`、`jp-26207.manufacturing_workers`、`jp-26207.retail_sales_since_2012`、`jp-26207.secondary_industry_share`、`jp-26207.working_age_share`、`jp-26208.aging_rate`、`jp-26208.census_unemployment_rate`、`jp-26208.child_population_share`、`jp-26208.households`、`jp-26208.manufacturing_workers`、`jp-26208.retail_sales_since_2012`、`jp-26208.secondary_industry_share`、`jp-26208.working_age_share`、`jp-26209.aging_rate`、`jp-26209.census_unemployment_rate`、`jp-26209.child_population_share`、`jp-26209.households`、`jp-26209.manufacturing_workers`、`jp-26209.retail_sales_since_2012`、`jp-26209.secondary_industry_share`、`jp-26209.working_age_share`、`jp-26210.aging_rate`、`jp-26210.census_unemployment_rate`、`jp-26210.child_population_share`、`jp-26210.households`、`jp-26210.manufacturing_workers`、`jp-26210.retail_sales_since_2012`、`jp-26210.secondary_industry_share`、`jp-26210.working_age_share`、`jp-26211.aging_rate`、`jp-26211.census_unemployment_rate`、`jp-26211.child_population_share`、`jp-26211.households`、`jp-26211.manufacturing_workers`、`jp-26211.retail_sales_since_2012`、`jp-26211.secondary_industry_share`、`jp-26211.working_age_share`、`jp-27100.aging_rate`、`jp-27100.census_unemployment_rate`、`jp-27100.child_population_share`、`jp-27100.manufacturing_workers`、`jp-27100.retail_sales_since_2012`、`jp-27100.secondary_industry_share`、`jp-27100.working_age_share`、`jp-27140.aging_rate`、`jp-27140.census_unemployment_rate`、`jp-27140.child_population_share`、`jp-27140.households`、`jp-27140.manufacturing_workers`、`jp-27140.retail_sales_since_2012`、`jp-27140.secondary_industry_share`、`jp-27140.working_age_share`、`jp-27203.aging_rate`、`jp-27203.census_unemployment_rate`、`jp-27203.child_population_share`、`jp-27203.manufacturing_workers`、`jp-27203.retail_sales_since_2012`、`jp-27203.secondary_industry_share`、`jp-27203.working_age_share`、`jp-27204.aging_rate`、`jp-27204.census_unemployment_rate`、`jp-27204.child_population_share`、`jp-27204.households`、`jp-27204.manufacturing_workers`、`jp-27204.retail_sales_since_2012`、`jp-27204.secondary_industry_share`、`jp-27204.working_age_share`、`jp-27205.aging_rate`、`jp-27205.census_unemployment_rate`、`jp-27205.child_population_share`、`jp-27205.households`、`jp-27205.manufacturing_workers`、`jp-27205.retail_sales_since_2012`、`jp-27205.secondary_industry_share`、`jp-27205.working_age_share`、`jp-27207.aging_rate`、`jp-27207.census_unemployment_rate`、`jp-27207.child_population_share`、`jp-27207.households`、`jp-27207.manufacturing_workers`、`jp-27207.retail_sales_since_2012`、`jp-27207.secondary_industry_share`、`jp-27207.working_age_share`、`jp-27211.aging_rate`、`jp-27211.census_unemployment_rate`、`jp-27211.child_population_share`、`jp-27211.households`、`jp-27211.manufacturing_workers`、`jp-27211.retail_sales_since_2012`、`jp-27211.secondary_industry_share`、`jp-27211.working_age_share`、`jp-27220.aging_rate`、`jp-27220.census_unemployment_rate`、`jp-27220.child_population_share`、`jp-27220.households`、`jp-27220.manufacturing_workers`、`jp-27220.retail_sales_since_2012`、`jp-27220.secondary_industry_share`、`jp-27220.working_age_share`、`jp-27224.aging_rate`、`jp-27224.census_unemployment_rate`、`jp-27224.child_population_share`、`jp-27224.manufacturing_workers`、`jp-27224.retail_sales_since_2012`、`jp-27224.secondary_industry_share`、`jp-27224.working_age_share`、`jp-27301.aging_rate`、`jp-27301.census_unemployment_rate`、`jp-27301.child_population_share`、`jp-27301.households`、`jp-27301.manufacturing_workers`、`jp-27301.retail_sales_since_2012`、`jp-27301.secondary_industry_share`、`jp-27301.working_age_share`、`jp-27321.aging_rate`、`jp-27321.census_unemployment_rate`、`jp-27321.child_population_share`、`jp-27321.households`、`jp-27321.manufacturing_workers`、`jp-27321.retail_sales_since_2012`、`jp-27321.secondary_industry_share`、`jp-27321.working_age_share`、`jp-27322.aging_rate`、`jp-27322.census_unemployment_rate`、`jp-27322.child_population_share`、`jp-27322.households`、`jp-27322.manufacturing_workers`、`jp-27322.retail_sales_since_2012`、`jp-27322.secondary_industry_share`、`jp-27322.working_age_share`、`jp-28100.aging_rate`、`jp-28100.census_unemployment_rate`、`jp-28100.child_population_share`、`jp-28100.manufacturing_workers`、`jp-28100.retail_sales_since_2012`、`jp-28100.secondary_industry_share`、`jp-28100.working_age_share`、`jp-28202.aging_rate`、`jp-28202.census_unemployment_rate`、`jp-28202.child_population_share`、`jp-28202.manufacturing_workers`、`jp-28202.retail_sales_since_2012`、`jp-28202.secondary_industry_share`、`jp-28202.working_age_share`、`jp-28204.aging_rate`、`jp-28204.census_unemployment_rate`、`jp-28204.child_population_share`、`jp-28204.manufacturing_workers`、`jp-28204.retail_sales_since_2012`、`jp-28204.secondary_industry_share`、`jp-28204.working_age_share`、`jp-28206.aging_rate`、`jp-28206.census_unemployment_rate`、`jp-28206.child_population_share`、`jp-28206.manufacturing_workers`、`jp-28206.retail_sales_since_2012`、`jp-28206.secondary_industry_share`、`jp-28206.working_age_share`、`jp-28207.aging_rate`、`jp-28207.census_unemployment_rate`、`jp-28207.child_population_share`、`jp-28207.manufacturing_workers`、`jp-28207.retail_sales_since_2012`、`jp-28207.secondary_industry_share`、`jp-28207.working_age_share`、`jp-28214.aging_rate`、`jp-28214.census_unemployment_rate`、`jp-28214.child_population_share`、`jp-28214.manufacturing_workers`、`jp-28214.retail_sales_since_2012`、`jp-28214.secondary_industry_share`、`jp-28214.working_age_share`、`jp-28217.aging_rate`、`jp-28217.census_unemployment_rate`、`jp-28217.child_population_share`、`jp-28217.manufacturing_workers`、`jp-28217.retail_sales_since_2012`、`jp-28217.secondary_industry_share`、`jp-28217.working_age_share`、`jp-28219.aging_rate`、`jp-28219.census_unemployment_rate`、`jp-28219.child_population_share`、`jp-28219.manufacturing_workers`、`jp-28219.retail_sales_since_2012`、`jp-28219.secondary_industry_share`、`jp-28219.working_age_share`、`jp-28301.aging_rate`、`jp-28301.census_unemployment_rate`、`jp-28301.child_population_share`、`jp-28301.manufacturing_workers`、`jp-28301.retail_sales_since_2012`、`jp-28301.secondary_industry_share`、`jp-28301.working_age_share`、`jp-29201.aging_rate`、`jp-29201.census_unemployment_rate`、`jp-29201.child_population_share`、`jp-29201.households`、`jp-29201.manufacturing_workers`、`jp-29201.retail_sales_since_2012`、`jp-29201.secondary_industry_share`、`jp-29201.working_age_share`、`jp-30201.aging_rate`、`jp-30201.census_unemployment_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.manufacturing_workers`、`jp-30201.retail_sales_since_2012`、`jp-30201.secondary_industry_share`、`jp-30201.working_age_share`、`jp-33100.aging_rate`、`jp-33100.census_unemployment_rate`、`jp-33100.child_population_share`、`jp-33100.households`、`jp-33100.manufacturing_workers`、`jp-33100.retail_sales_since_2012`、`jp-33100.secondary_industry_share`、`jp-33100.working_age_share`、`jp-34100.aging_rate`、`jp-34100.census_unemployment_rate`、`jp-34100.child_population_share`、`jp-34100.households`、`jp-34100.manufacturing_workers`、`jp-34100.retail_sales_since_2012`、`jp-34100.secondary_industry_share`、`jp-34100.working_age_share`、`jp-40100.aging_rate`、`jp-40100.census_unemployment_rate`、`jp-40100.child_population_share`、`jp-40100.households`、`jp-40100.manufacturing_workers`、`jp-40100.retail_sales_since_2012`、`jp-40100.secondary_industry_share`、`jp-40100.working_age_share`、`jp-40130.aging_rate`、`jp-40130.census_unemployment_rate`、`jp-40130.child_population_share`、`jp-40130.households`、`jp-40130.manufacturing_workers`、`jp-40130.retail_sales_since_2012`、`jp-40130.secondary_industry_share`、`jp-40130.working_age_share`、`jp-40203.aging_rate`、`jp-40203.census_unemployment_rate`、`jp-40203.child_population_share`、`jp-40203.households`、`jp-40203.manufacturing_workers`、`jp-40203.retail_sales_since_2012`、`jp-40203.secondary_industry_share`、`jp-40203.working_age_share`、`jp-43100.aging_rate`、`jp-43100.census_unemployment_rate`、`jp-43100.child_population_share`、`jp-43100.households`、`jp-43100.manufacturing_workers`、`jp-43100.retail_sales_since_2012`、`jp-43100.secondary_industry_share`、`jp-43100.working_age_share`、`jp-43216.aging_rate`、`jp-43216.census_unemployment_rate`、`jp-43216.child_population_share`、`jp-43216.households`、`jp-43216.manufacturing_workers`、`jp-43216.retail_sales_since_2012`、`jp-43216.secondary_industry_share`、`jp-43216.working_age_share`、`jp-43403.aging_rate`、`jp-43403.census_unemployment_rate`、`jp-43403.child_population_share`、`jp-43403.households`、`jp-43403.manufacturing_workers`、`jp-43403.retail_sales_since_2012`、`jp-43403.secondary_industry_share`、`jp-43403.working_age_share`、`jp-43404.aging_rate`、`jp-43404.census_unemployment_rate`、`jp-43404.child_population_share`、`jp-43404.households`、`jp-43404.manufacturing_workers`、`jp-43404.retail_sales_since_2012`、`jp-43404.secondary_industry_share`、`jp-43404.working_age_share`、`jp-47201.aging_rate`、`jp-47201.census_unemployment_rate`、`jp-47201.child_population_share`、`jp-47201.households`、`jp-47201.manufacturing_workers`、`jp-47201.retail_sales_since_2012`、`jp-47201.secondary_industry_share`、`jp-47201.working_age_share`、`jp-47211.aging_rate`、`jp-47211.census_unemployment_rate`、`jp-47211.child_population_share`、`jp-47211.households`、`jp-47211.manufacturing_workers`、`jp-47211.retail_sales_since_2012`、`jp-47211.secondary_industry_share`、`jp-47211.working_age_share`、`jp.census_unemployment_rate`、`jp.census_unemployment_rate_by_municipality`、`jp.manufacturing_workers`、`jp.secondary_industry_share`、`jp.secondary_industry_share_by_municipality` |
| `oecd-data-explorer` | OECD（経済協力開発機構） | 要確認（OECD Terms and Conditions。2024年7月以降の公開物は CC BY 4.0 と案内されている） | 要確認 | 不明（置かない） | `jp.female_lfpr`、`jp.industry_employment_share`、`jp.services_employment_share`、`us-jp.female_lfpr`、`us-jp.industry_employment_share`、`us-jp.services_employment_share`、`us.female_lfpr`、`us.industry_employment_share`、`us.services_employment_share` |
| `us-nces-digest` | U.S. Department of Education, National Center for Education Statistics（米国教育統計センター） | 要確認（米国教育省 IES のサイトの「Permission to Replicate Information」） | 要確認 | 不明（置かない） | `us-jp.university_enrollment`、`us.college_enrollment_rate` |
| `us-census-cps-households` | U.S. Census Bureau（米国国勢調査局） | 要確認（Census Bureau の引用の方針） | 要確認 | 不明（置かない） | `us-jp.one_person_household_share`、`us.one_person_household_share` |
| `us-census-ecommerce` | U.S. Census Bureau（米国国勢調査局） | 要確認（Census Bureau の引用の方針） | 要確認 | 不明（置かない） | `us.ecommerce_share` |
| `worldbank-pink-sheet` | World Bank（世界銀行） | CC BY 4.0（World Bank が作成したデータセットの既定。Terms of Use for Datasets の追加条件つき） | 確認済み | 可 | `world.crude_oil_price` |
| `ggdc-pwt-11` | Groningen Growth and Development Centre（フローニンゲン大学） | CC BY 4.0（Creative Commons Attribution 4.0 International） | 確認済み | 可 | `cn.real_gdp_ppp`、`de.real_gdp_ppp`、`jp.real_gdp_ppp`、`kr.real_gdp_ppp`、`us.real_gdp_ppp` |
| `jp-esri-sna-quarterly` | 内閣府 経済社会総合研究所 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.real_gdp` |
| `jp-esri-sna-2015-retroactive` | 内閣府 経済社会総合研究所 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.real_gdp` |
| `jp-esri-sna-1998-68sna` | 内閣府 経済社会総合研究所 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.real_gdp` |
| `jp-cao-annual-economic-report` | 内閣府（旧・経済企画庁） | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-1930-showa-depression`、`jp-1950-korean-war-boom`、`jp-1956-postwar-is-over`、`jp-1973-oil-crisis`、`jp-1985-plaza-accord`、`jp-1989-discount-rate-hikes`、`jp-1995-hollowing-out`、`world-2008-global-financial-crisis`、`world-2020-covid-19-pandemic` |
| `jp-cao-world-economic-report` | 内閣府（旧・経済企画庁） | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `cn-1978-reform-and-opening`、`cn-1988-inflation-and-tightening`、`cn-1993-overheating`、`de-1989-berlin-wall`、`de-1990-unification`、`de-1999-euro`、`kr-1965-export-industrialization`、`kr-1980-recession`、`kr-1987-democratization`、`kr-1996-oecd`、`kr-1997-currency-crisis` |
| `jp-cao-world-economic-trends` | 内閣府 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `cn-1979-one-child-policy`、`cn-2001-wto`、`cn-2008-stimulus`、`cn-2015-two-child-policy`、`de-2003-labour-market-reform`、`de-2011-nuclear-phase-out`、`world-2022-energy-price-surge` |
| `us-frb-monetary-policy-report` | Board of Governors of the Federal Reserve System（連邦準備制度理事会） | パブリックドメイン（FRB のウェブサイトの免責事項・著作権の案内） | 確認済み | 可 | `world-2008-global-financial-crisis`、`world-2020-covid-19-pandemic` |
| `jp-takarazuka-population-estimates` | 兵庫県宝塚市 | 宝塚市オープンデータ（CC BY 4.0）に準じると考えられるが、掲載ページにライセンスの表示がない | 要確認 | 不明（置かない） | `jp-28214.households`、`jp-28214.population` |
| `jp-takarazuka-statistical-book` | 兵庫県宝塚市 | CC BY 4.0（Creative Commons Attribution 4.0 International）（宝塚市オープンデータ） | 確認済み | 可 | `jp-28214-1954-takarazuka-city-founded`、`jp-28214-1987-population-200000`、`jp-28214.general_account_expenditure`、`jp-28214.general_account_revenue`、`jp-28214.population_before_city` |
| `jp-mlit-ksj-land-price` | 国土交通省 | 公共データ利用規約（第1.0版）（PDL1.0）（国土数値情報の利用許諾条件「オープンデータ（CC BY 4.0）」、2019年以降のデータ） | 確認済み | 可 | `jp-01100.influence_limits`、`jp-01100.residential_land_price`、`jp-01100.residential_land_price_change`、`jp-01202.influence_limits`、`jp-01202.residential_land_price`、`jp-01202.residential_land_price_change`、`jp-01204.influence_limits`、`jp-01204.residential_land_price`、`jp-01204.residential_land_price_change`、`jp-04100.influence_limits`、`jp-04100.residential_land_price`、`jp-04100.residential_land_price_change`、`jp-08201.influence_limits`、`jp-08201.residential_land_price`、`jp-08201.residential_land_price_change`、`jp-09201.influence_limits`、`jp-09201.residential_land_price`、`jp-09201.residential_land_price_change`、`jp-10201.influence_limits`、`jp-10201.residential_land_price`、`jp-10201.residential_land_price_change`、`jp-11100.influence_limits`、`jp-11100.residential_land_price`、`jp-11100.residential_land_price_change`、`jp-12100.influence_limits`、`jp-12100.residential_land_price`、`jp-12100.residential_land_price_change`、`jp-13104.influence_limits`、`jp-13104.residential_land_price`、`jp-13104.residential_land_price_change`、`jp-13108.influence_limits`、`jp-13108.residential_land_price`、`jp-13108.residential_land_price_change`、`jp-13112.influence_limits`、`jp-13112.residential_land_price`、`jp-13112.residential_land_price_change`、`jp-14100.influence_limits`、`jp-14100.residential_land_price`、`jp-14100.residential_land_price_change`、`jp-14130.influence_limits`、`jp-14130.residential_land_price`、`jp-14130.residential_land_price_change`、`jp-14150.influence_limits`、`jp-14150.residential_land_price`、`jp-14150.residential_land_price_change`、`jp-15100.influence_limits`、`jp-15100.residential_land_price`、`jp-15100.residential_land_price_change`、`jp-22100.influence_limits`、`jp-22100.residential_land_price`、`jp-22100.residential_land_price_change`、`jp-22130.influence_limits`、`jp-22130.residential_land_price`、`jp-22130.residential_land_price_change`、`jp-23100.influence_limits`、`jp-23100.residential_land_price`、`jp-23100.residential_land_price_change`、`jp-25201.influence_limits`、`jp-25201.residential_land_price`、`jp-25201.residential_land_price_change`、`jp-26100.influence_limits`、`jp-26100.residential_land_price`、`jp-26100.residential_land_price_change`、`jp-26204.influence_limits`、`jp-26204.residential_land_price`、`jp-26204.residential_land_price_change`、`jp-26206.influence_limits`、`jp-26206.residential_land_price`、`jp-26206.residential_land_price_change`、`jp-26207.influence_limits`、`jp-26207.residential_land_price`、`jp-26207.residential_land_price_change`、`jp-26208.influence_limits`、`jp-26208.residential_land_price`、`jp-26208.residential_land_price_change`、`jp-26209.influence_limits`、`jp-26209.residential_land_price`、`jp-26209.residential_land_price_change`、`jp-26210.influence_limits`、`jp-26210.residential_land_price`、`jp-26210.residential_land_price_change`、`jp-26211.influence_limits`、`jp-26211.residential_land_price`、`jp-26211.residential_land_price_change`、`jp-27100.influence_limits`、`jp-27100.residential_land_price`、`jp-27100.residential_land_price_change`、`jp-27140.influence_limits`、`jp-27140.residential_land_price`、`jp-27140.residential_land_price_change`、`jp-27203.influence_limits`、`jp-27203.residential_land_price`、`jp-27203.residential_land_price_change`、`jp-27204.influence_limits`、`jp-27204.residential_land_price`、`jp-27204.residential_land_price_change`、`jp-27205.influence_limits`、`jp-27205.residential_land_price`、`jp-27205.residential_land_price_change`、`jp-27207.influence_limits`、`jp-27207.residential_land_price`、`jp-27207.residential_land_price_change`、`jp-27211.influence_limits`、`jp-27211.residential_land_price`、`jp-27211.residential_land_price_change`、`jp-27220.influence_limits`、`jp-27220.residential_land_price`、`jp-27220.residential_land_price_change`、`jp-27224.influence_limits`、`jp-27224.residential_land_price`、`jp-27224.residential_land_price_change`、`jp-27301.influence_limits`、`jp-27301.residential_land_price`、`jp-27301.residential_land_price_change`、`jp-27321.influence_limits`、`jp-27321.residential_land_price`、`jp-27321.residential_land_price_change`、`jp-27322.influence_limits`、`jp-27322.residential_land_price`、`jp-27322.residential_land_price_change`、`jp-28100.influence_limits`、`jp-28100.residential_land_price`、`jp-28100.residential_land_price_change`、`jp-28202.influence_limits`、`jp-28202.residential_land_price`、`jp-28202.residential_land_price_change`、`jp-28204.influence_limits`、`jp-28204.residential_land_price`、`jp-28204.residential_land_price_change`、`jp-28206.influence_limits`、`jp-28206.residential_land_price`、`jp-28206.residential_land_price_change`、`jp-28207.influence_limits`、`jp-28207.residential_land_price`、`jp-28207.residential_land_price_change`、`jp-28214.influence_limits`、`jp-28214.residential_land_price`、`jp-28214.residential_land_price_change`、`jp-28217.influence_limits`、`jp-28217.residential_land_price`、`jp-28217.residential_land_price_change`、`jp-28219.influence_limits`、`jp-28219.residential_land_price`、`jp-28219.residential_land_price_change`、`jp-28301.influence_limits`、`jp-28301.residential_land_price`、`jp-28301.residential_land_price_change`、`jp-29201.influence_limits`、`jp-29201.residential_land_price`、`jp-29201.residential_land_price_change`、`jp-30201.influence_limits`、`jp-30201.residential_land_price`、`jp-30201.residential_land_price_change`、`jp-33100.influence_limits`、`jp-33100.residential_land_price`、`jp-33100.residential_land_price_change`、`jp-34100.influence_limits`、`jp-34100.residential_land_price`、`jp-34100.residential_land_price_change`、`jp-40100.influence_limits`、`jp-40100.residential_land_price`、`jp-40100.residential_land_price_change`、`jp-40130.influence_limits`、`jp-40130.residential_land_price`、`jp-40130.residential_land_price_change`、`jp-40203.influence_limits`、`jp-40203.residential_land_price`、`jp-40203.residential_land_price_change`、`jp-43100.influence_limits`、`jp-43100.residential_land_price`、`jp-43100.residential_land_price_change`、`jp-43216.influence_limits`、`jp-43216.residential_land_price`、`jp-43216.residential_land_price_change`、`jp-43403.influence_limits`、`jp-43403.residential_land_price`、`jp-43403.residential_land_price_change`、`jp-43404.influence_limits`、`jp-43404.residential_land_price`、`jp-43404.residential_land_price_change`、`jp-47201.influence_limits`、`jp-47201.residential_land_price`、`jp-47201.residential_land_price_change`、`jp-47211.influence_limits`、`jp-47211.residential_land_price`、`jp-47211.residential_land_price_change`、`jp.residential_land_price_by_municipality` |
| `jp-cao-municipal-economy-data` | 内閣府 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-01100.influence_limits`、`jp-01100.retail_sales`、`jp-01202.influence_limits`、`jp-01202.retail_sales`、`jp-01204.influence_limits`、`jp-01204.retail_sales`、`jp-04100.influence_limits`、`jp-04100.retail_sales`、`jp-08201.influence_limits`、`jp-08201.retail_sales`、`jp-09201.influence_limits`、`jp-09201.retail_sales`、`jp-10201.influence_limits`、`jp-10201.retail_sales`、`jp-11100.influence_limits`、`jp-11100.retail_sales`、`jp-12100.influence_limits`、`jp-12100.retail_sales`、`jp-13104.influence_limits`、`jp-13104.retail_sales`、`jp-13108.influence_limits`、`jp-13108.retail_sales`、`jp-13112.influence_limits`、`jp-13112.retail_sales`、`jp-14100.influence_limits`、`jp-14100.retail_sales`、`jp-14130.influence_limits`、`jp-14130.retail_sales`、`jp-14150.influence_limits`、`jp-14150.retail_sales`、`jp-15100.influence_limits`、`jp-15100.retail_sales`、`jp-22100.influence_limits`、`jp-22100.retail_sales`、`jp-22130.influence_limits`、`jp-22130.retail_sales`、`jp-23100.influence_limits`、`jp-23100.retail_sales`、`jp-25201.influence_limits`、`jp-25201.retail_sales`、`jp-26100.influence_limits`、`jp-26100.retail_sales`、`jp-26204.influence_limits`、`jp-26204.retail_sales`、`jp-26206.influence_limits`、`jp-26206.retail_sales`、`jp-26207.influence_limits`、`jp-26207.retail_sales`、`jp-26208.influence_limits`、`jp-26208.retail_sales`、`jp-26209.influence_limits`、`jp-26209.retail_sales`、`jp-26210.influence_limits`、`jp-26210.retail_sales`、`jp-26211.influence_limits`、`jp-26211.retail_sales`、`jp-27100.influence_limits`、`jp-27100.retail_sales`、`jp-27140.influence_limits`、`jp-27140.retail_sales`、`jp-27203.influence_limits`、`jp-27203.retail_sales`、`jp-27204.influence_limits`、`jp-27204.retail_sales`、`jp-27205.influence_limits`、`jp-27205.retail_sales`、`jp-27207.influence_limits`、`jp-27207.retail_sales`、`jp-27211.influence_limits`、`jp-27211.retail_sales`、`jp-27220.influence_limits`、`jp-27220.retail_sales`、`jp-27224.influence_limits`、`jp-27224.retail_sales`、`jp-27301.influence_limits`、`jp-27301.retail_sales`、`jp-27321.influence_limits`、`jp-27321.retail_sales`、`jp-27322.influence_limits`、`jp-27322.retail_sales`、`jp-28100.influence_limits`、`jp-28100.retail_sales`、`jp-28202.influence_limits`、`jp-28202.retail_sales`、`jp-28204.influence_limits`、`jp-28204.retail_sales`、`jp-28206.influence_limits`、`jp-28206.retail_sales`、`jp-28207.influence_limits`、`jp-28207.retail_sales`、`jp-28214.influence_limits`、`jp-28214.retail_sales`、`jp-28217.influence_limits`、`jp-28217.retail_sales`、`jp-28219.influence_limits`、`jp-28219.retail_sales`、`jp-28301.influence_limits`、`jp-28301.retail_sales`、`jp-29201.influence_limits`、`jp-29201.retail_sales`、`jp-30201.influence_limits`、`jp-30201.retail_sales`、`jp-33100.influence_limits`、`jp-33100.retail_sales`、`jp-34100.influence_limits`、`jp-34100.retail_sales`、`jp-40100.influence_limits`、`jp-40100.retail_sales`、`jp-40130.influence_limits`、`jp-40130.retail_sales`、`jp-40203.influence_limits`、`jp-40203.retail_sales`、`jp-43100.influence_limits`、`jp-43100.retail_sales`、`jp-43216.influence_limits`、`jp-43216.retail_sales`、`jp-43403.influence_limits`、`jp-43403.retail_sales`、`jp-43404.influence_limits`、`jp-43404.retail_sales`、`jp-47201.influence_limits`、`jp-47201.retail_sales`、`jp-47211.influence_limits`、`jp-47211.retail_sales` |
| `jp-takarazuka-press-release` | 兵庫県宝塚市 | 宝塚市ホームページの掲載資料（利用条件の表示なし） | 要確認 | 不明（置かない） | `jp-28214-1970-nakayamadai-new-town` |
| `jp-ndma-website` | 防災庁（旧・内閣府（防災担当）） | 防災庁ウェブサイトの掲載情報（利用規約・ライセンスの表示なし） | 要確認 | 不明（置かない） | `jp-1923-great-kanto-earthquake`、`jp-28-1995-hanshin-awaji-earthquake`、`jp-28100-1995-earthquake-damage`、`jp-28100.earthquake_houses_destroyed`、`jp-28100.earthquake_houses_half_destroyed`、`jp-28202-1995-earthquake-damage`、`jp-28202.earthquake_houses_destroyed`、`jp-28202.earthquake_houses_half_destroyed`、`jp-28204-1995-earthquake-damage`、`jp-28204.earthquake_houses_destroyed`、`jp-28204.earthquake_houses_half_destroyed`、`jp-28206-1995-earthquake-damage`、`jp-28206.earthquake_houses_destroyed`、`jp-28206.earthquake_houses_half_destroyed`、`jp-28207-1995-earthquake-damage`、`jp-28207.earthquake_houses_destroyed`、`jp-28207.earthquake_houses_half_destroyed`、`jp-28214-1995-earthquake-damage`、`jp-28214.earthquake_houses_destroyed`、`jp-28214.earthquake_houses_half_destroyed`、`jp-28217-1995-earthquake-damage`、`jp-28217.earthquake_houses_destroyed`、`jp-28217.earthquake_houses_half_destroyed`、`jp-33-2018-july-heavy-rain`、`jp-34-2018-july-heavy-rain`、`jp-43-2016-kumamoto-earthquake` |
| `jp-stat-family-income-expenditure-survey` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.household_consumption`、`jp.household_size` |
| `jp-mhlw-wage-structure-survey` | 厚生労働省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.annual_earnings_by_age_education`、`jp.annual_earnings_by_age_employment_firm_size`、`jp.annual_earnings_by_age_industry` |
| `jp-mic-input-output-table` | 総務省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.value_added_by_industry_and_demand` |
| `jp-mhlw-employment-referrals` | 厚生労働省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.job_openings_ratio` |
| `jp-mof-tax-policy` | 財務省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.income_tax` |
| `jp-mof-fiscal-history` | 財務省 財務総合政策研究所 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.housing_loan_deduction` |
| `jp-nta-tax-answer` | 国税庁 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.basic_deduction`、`jp.employment_income_deduction`、`jp.income_tax`、`jp.reconstruction_surtax` |
| `jp-nta-housing-loan-deduction` | 国税庁 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.housing_loan_deduction` |
| `jp-mic-local-tax` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.housing_loan_deduction`、`jp.resident_tax`、`jp.resident_tax_basic_deduction` |
| `jp-mic-local-government-codes` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp.municipal_boundaries`、`jp.residential_building_cost_non_wood`、`jp.residential_building_cost_wood`、`jp.residential_land_price_by_municipality` |
| `jp-mhlw-website` | 厚生労働省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-1961-universal-pension`、`jp.employment_insurance`、`jp.old_age_pension`、`jp.welfare_pension_insurance` |
| `jp-nenkin-website` | 日本年金機構 | 日本年金機構ホームページの利用条件（未確認） | 要確認 | 不明（置かない） | `jp.old_age_pension`、`jp.old_age_pension_birth_cohort`、`jp.welfare_pension_insurance` |
| `jp-kyoukaikenpo-website` | 全国健康保険協会（協会けんぽ） | 全国健康保険協会ホームページの利用条件（未確認） | 要確認 | 不明（置かない） | `jp-01.health_insurance`、`jp-04.health_insurance`、`jp-08.health_insurance`、`jp-09.health_insurance`、`jp-10.health_insurance`、`jp-11.health_insurance`、`jp-12.health_insurance`、`jp-13.health_insurance`、`jp-14.health_insurance`、`jp-15.health_insurance`、`jp-22.health_insurance`、`jp-23.health_insurance`、`jp-25.health_insurance`、`jp-26.health_insurance`、`jp-27.health_insurance`、`jp-28.health_insurance`、`jp-29.health_insurance`、`jp-30.health_insurance`、`jp-33.health_insurance`、`jp-34.health_insurance`、`jp-40.health_insurance`、`jp-43.health_insurance`、`jp-47.health_insurance` |
| `jp-mlit-ksj-administrative-areas` | 国土交通省 | 国土数値情報ダウンロードサイトコンテンツ利用規約（政府標準利用規約準拠版）（データの個別ページの使用許諾条件「オープンデータ（CC_BY_4.0）」） | 確認済み | 可 | `jp.municipal_boundaries` |
| `jp-mlit-ksj-did` | 国土交通省 | 国土数値情報ダウンロードサイトコンテンツ利用規約（政府標準利用規約準拠版）（データの個別ページの使用許諾条件「1995年（平成7年）以降：商用可」） | 確認済み | 可 | `jp.did_1995`、`jp.did_2000`、`jp.did_2005`、`jp.did_2010`、`jp.did_2015`、`jp.did_2020` |
| `jp-gsi-tiles` | 国土地理院 | 国土地理院コンテンツ利用規約（地理院タイル一覧の「地理院タイルのご利用について」） | 確認済み | 不可 | `jp.gsi_basemap` |
| `jp-ipss-population-projection-2023` | 国立社会保障・人口問題研究所 | 公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」） | 確認済み | 可 | `countries/jp/projections/aging_rate.high.json`、`countries/jp/projections/aging_rate.low.json`、`countries/jp/projections/aging_rate.medium.json`、`countries/jp/projections/population.high.json`、`countries/jp/projections/population.low.json`、`countries/jp/projections/population.medium.json`、`countries/jp/projections/total_fertility_rate.high.json`、`countries/jp/projections/total_fertility_rate.low.json`、`countries/jp/projections/total_fertility_rate.medium.json`、`countries/jp/projections/working_age_share.high.json`、`countries/jp/projections/working_age_share.low.json`、`countries/jp/projections/working_age_share.medium.json`、`jp.mortality` |
| `jp-ipss-mortality-database` | 国立社会保障・人口問題研究所 | 公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」） | 確認済み | 可 | `jp.mortality` |
| `jp-ipss-regional-projection-2023` | 国立社会保障・人口問題研究所 | 公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」） | 確認済み | 可 | `regions/jp-aichi-nagoya/projections/aging_rate.medium.json`、`regions/jp-aichi-nagoya/projections/child_population_share.medium.json`、`regions/jp-aichi-nagoya/projections/population.medium.json`、`regions/jp-aichi-nagoya/projections/working_age_share.medium.json`、`regions/jp-chiba-chiba/projections/aging_rate.medium.json`、`regions/jp-chiba-chiba/projections/child_population_share.medium.json`、`regions/jp-chiba-chiba/projections/population.medium.json`、`regions/jp-chiba-chiba/projections/working_age_share.medium.json`、`regions/jp-fukuoka-fukuoka/projections/aging_rate.medium.json`、`regions/jp-fukuoka-fukuoka/projections/child_population_share.medium.json`、`regions/jp-fukuoka-fukuoka/projections/population.medium.json`、`regions/jp-fukuoka-fukuoka/projections/working_age_share.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/aging_rate.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/child_population_share.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/population.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/working_age_share.medium.json`、`regions/jp-fukuoka-kurume/projections/aging_rate.medium.json`、`regions/jp-fukuoka-kurume/projections/child_population_share.medium.json`、`regions/jp-fukuoka-kurume/projections/population.medium.json`、`regions/jp-fukuoka-kurume/projections/working_age_share.medium.json`、`regions/jp-gunma-maebashi/projections/aging_rate.medium.json`、`regions/jp-gunma-maebashi/projections/child_population_share.medium.json`、`regions/jp-gunma-maebashi/projections/population.medium.json`、`regions/jp-gunma-maebashi/projections/working_age_share.medium.json`、`regions/jp-hanshin-amagasaki/projections/aging_rate.medium.json`、`regions/jp-hanshin-amagasaki/projections/child_population_share.medium.json`、`regions/jp-hanshin-amagasaki/projections/population.medium.json`、`regions/jp-hanshin-amagasaki/projections/working_age_share.medium.json`、`regions/jp-hanshin-ashiya/projections/aging_rate.medium.json`、`regions/jp-hanshin-ashiya/projections/child_population_share.medium.json`、`regions/jp-hanshin-ashiya/projections/population.medium.json`、`regions/jp-hanshin-ashiya/projections/working_age_share.medium.json`、`regions/jp-hanshin-inagawa/projections/aging_rate.medium.json`、`regions/jp-hanshin-inagawa/projections/child_population_share.medium.json`、`regions/jp-hanshin-inagawa/projections/population.medium.json`、`regions/jp-hanshin-inagawa/projections/working_age_share.medium.json`、`regions/jp-hanshin-itami/projections/aging_rate.medium.json`、`regions/jp-hanshin-itami/projections/child_population_share.medium.json`、`regions/jp-hanshin-itami/projections/population.medium.json`、`regions/jp-hanshin-itami/projections/working_age_share.medium.json`、`regions/jp-hanshin-kawanishi/projections/aging_rate.medium.json`、`regions/jp-hanshin-kawanishi/projections/child_population_share.medium.json`、`regions/jp-hanshin-kawanishi/projections/population.medium.json`、`regions/jp-hanshin-kawanishi/projections/working_age_share.medium.json`、`regions/jp-hanshin-nishinomiya/projections/aging_rate.medium.json`、`regions/jp-hanshin-nishinomiya/projections/child_population_share.medium.json`、`regions/jp-hanshin-nishinomiya/projections/population.medium.json`、`regions/jp-hanshin-nishinomiya/projections/working_age_share.medium.json`、`regions/jp-hanshin-sanda/projections/aging_rate.medium.json`、`regions/jp-hanshin-sanda/projections/child_population_share.medium.json`、`regions/jp-hanshin-sanda/projections/population.medium.json`、`regions/jp-hanshin-sanda/projections/working_age_share.medium.json`、`regions/jp-hanshin/projections/aging_rate.medium.json`、`regions/jp-hanshin/projections/child_population_share.medium.json`、`regions/jp-hanshin/projections/population.medium.json`、`regions/jp-hanshin/projections/working_age_share.medium.json`、`regions/jp-hiroshima-hiroshima/projections/aging_rate.medium.json`、`regions/jp-hiroshima-hiroshima/projections/child_population_share.medium.json`、`regions/jp-hiroshima-hiroshima/projections/population.medium.json`、`regions/jp-hiroshima-hiroshima/projections/working_age_share.medium.json`、`regions/jp-hokkaido-asahikawa/projections/aging_rate.medium.json`、`regions/jp-hokkaido-asahikawa/projections/child_population_share.medium.json`、`regions/jp-hokkaido-asahikawa/projections/population.medium.json`、`regions/jp-hokkaido-asahikawa/projections/working_age_share.medium.json`、`regions/jp-hokkaido-hakodate/projections/aging_rate.medium.json`、`regions/jp-hokkaido-hakodate/projections/child_population_share.medium.json`、`regions/jp-hokkaido-hakodate/projections/population.medium.json`、`regions/jp-hokkaido-hakodate/projections/working_age_share.medium.json`、`regions/jp-hokkaido-sapporo/projections/aging_rate.medium.json`、`regions/jp-hokkaido-sapporo/projections/child_population_share.medium.json`、`regions/jp-hokkaido-sapporo/projections/population.medium.json`、`regions/jp-hokkaido-sapporo/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/population.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-ikeda/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-ikeda/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-ikeda/projections/population.medium.json`、`regions/jp-hokusetsu-ikeda/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-minoh/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-minoh/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-minoh/projections/population.medium.json`、`regions/jp-hokusetsu-minoh/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-nose/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-nose/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-nose/projections/population.medium.json`、`regions/jp-hokusetsu-nose/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-settsu/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-settsu/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-settsu/projections/population.medium.json`、`regions/jp-hokusetsu-settsu/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/population.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-suita/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-suita/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-suita/projections/population.medium.json`、`regions/jp-hokusetsu-suita/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/population.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/population.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-toyono/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-toyono/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-toyono/projections/population.medium.json`、`regions/jp-hokusetsu-toyono/projections/working_age_share.medium.json`、`regions/jp-hyogo-kobe/projections/aging_rate.medium.json`、`regions/jp-hyogo-kobe/projections/child_population_share.medium.json`、`regions/jp-hyogo-kobe/projections/population.medium.json`、`regions/jp-hyogo-kobe/projections/working_age_share.medium.json`、`regions/jp-ibaraki-mito/projections/aging_rate.medium.json`、`regions/jp-ibaraki-mito/projections/child_population_share.medium.json`、`regions/jp-ibaraki-mito/projections/population.medium.json`、`regions/jp-ibaraki-mito/projections/working_age_share.medium.json`、`regions/jp-kanagawa-kawasaki/projections/aging_rate.medium.json`、`regions/jp-kanagawa-kawasaki/projections/child_population_share.medium.json`、`regions/jp-kanagawa-kawasaki/projections/population.medium.json`、`regions/jp-kanagawa-kawasaki/projections/working_age_share.medium.json`、`regions/jp-kanagawa-sagamihara/projections/aging_rate.medium.json`、`regions/jp-kanagawa-sagamihara/projections/child_population_share.medium.json`、`regions/jp-kanagawa-sagamihara/projections/population.medium.json`、`regions/jp-kanagawa-sagamihara/projections/working_age_share.medium.json`、`regions/jp-kanagawa-yokohama/projections/aging_rate.medium.json`、`regions/jp-kanagawa-yokohama/projections/child_population_share.medium.json`、`regions/jp-kanagawa-yokohama/projections/population.medium.json`、`regions/jp-kanagawa-yokohama/projections/working_age_share.medium.json`、`regions/jp-kumamoto-kikuyo/projections/aging_rate.medium.json`、`regions/jp-kumamoto-kikuyo/projections/child_population_share.medium.json`、`regions/jp-kumamoto-kikuyo/projections/population.medium.json`、`regions/jp-kumamoto-kikuyo/projections/working_age_share.medium.json`、`regions/jp-kumamoto-koshi/projections/aging_rate.medium.json`、`regions/jp-kumamoto-koshi/projections/child_population_share.medium.json`、`regions/jp-kumamoto-koshi/projections/population.medium.json`、`regions/jp-kumamoto-koshi/projections/working_age_share.medium.json`、`regions/jp-kumamoto-kumamoto/projections/aging_rate.medium.json`、`regions/jp-kumamoto-kumamoto/projections/child_population_share.medium.json`、`regions/jp-kumamoto-kumamoto/projections/population.medium.json`、`regions/jp-kumamoto-kumamoto/projections/working_age_share.medium.json`、`regions/jp-kumamoto-ozu/projections/aging_rate.medium.json`、`regions/jp-kumamoto-ozu/projections/child_population_share.medium.json`、`regions/jp-kumamoto-ozu/projections/population.medium.json`、`regions/jp-kumamoto-ozu/projections/working_age_share.medium.json`、`regions/jp-kyoto-joyo/projections/aging_rate.medium.json`、`regions/jp-kyoto-joyo/projections/child_population_share.medium.json`、`regions/jp-kyoto-joyo/projections/population.medium.json`、`regions/jp-kyoto-joyo/projections/working_age_share.medium.json`、`regions/jp-kyoto-kameoka/projections/aging_rate.medium.json`、`regions/jp-kyoto-kameoka/projections/child_population_share.medium.json`、`regions/jp-kyoto-kameoka/projections/population.medium.json`、`regions/jp-kyoto-kameoka/projections/working_age_share.medium.json`、`regions/jp-kyoto-kyotanabe/projections/aging_rate.medium.json`、`regions/jp-kyoto-kyotanabe/projections/child_population_share.medium.json`、`regions/jp-kyoto-kyotanabe/projections/population.medium.json`、`regions/jp-kyoto-kyotanabe/projections/working_age_share.medium.json`、`regions/jp-kyoto-kyoto/projections/aging_rate.medium.json`、`regions/jp-kyoto-kyoto/projections/child_population_share.medium.json`、`regions/jp-kyoto-kyoto/projections/population.medium.json`、`regions/jp-kyoto-kyoto/projections/working_age_share.medium.json`、`regions/jp-kyoto-muko/projections/aging_rate.medium.json`、`regions/jp-kyoto-muko/projections/child_population_share.medium.json`、`regions/jp-kyoto-muko/projections/population.medium.json`、`regions/jp-kyoto-muko/projections/working_age_share.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/aging_rate.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/child_population_share.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/population.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/working_age_share.medium.json`、`regions/jp-kyoto-uji/projections/aging_rate.medium.json`、`regions/jp-kyoto-uji/projections/child_population_share.medium.json`、`regions/jp-kyoto-uji/projections/population.medium.json`、`regions/jp-kyoto-uji/projections/working_age_share.medium.json`、`regions/jp-kyoto-yawata/projections/aging_rate.medium.json`、`regions/jp-kyoto-yawata/projections/child_population_share.medium.json`、`regions/jp-kyoto-yawata/projections/population.medium.json`、`regions/jp-kyoto-yawata/projections/working_age_share.medium.json`、`regions/jp-miyagi-sendai/projections/aging_rate.medium.json`、`regions/jp-miyagi-sendai/projections/child_population_share.medium.json`、`regions/jp-miyagi-sendai/projections/population.medium.json`、`regions/jp-miyagi-sendai/projections/working_age_share.medium.json`、`regions/jp-nara-nara/projections/aging_rate.medium.json`、`regions/jp-nara-nara/projections/child_population_share.medium.json`、`regions/jp-nara-nara/projections/population.medium.json`、`regions/jp-nara-nara/projections/working_age_share.medium.json`、`regions/jp-niigata-niigata/projections/aging_rate.medium.json`、`regions/jp-niigata-niigata/projections/child_population_share.medium.json`、`regions/jp-niigata-niigata/projections/population.medium.json`、`regions/jp-niigata-niigata/projections/working_age_share.medium.json`、`regions/jp-okayama-okayama/projections/aging_rate.medium.json`、`regions/jp-okayama-okayama/projections/child_population_share.medium.json`、`regions/jp-okayama-okayama/projections/population.medium.json`、`regions/jp-okayama-okayama/projections/working_age_share.medium.json`、`regions/jp-okinawa-naha/projections/aging_rate.medium.json`、`regions/jp-okinawa-naha/projections/child_population_share.medium.json`、`regions/jp-okinawa-naha/projections/population.medium.json`、`regions/jp-okinawa-naha/projections/working_age_share.medium.json`、`regions/jp-okinawa-okinawa/projections/aging_rate.medium.json`、`regions/jp-okinawa-okinawa/projections/child_population_share.medium.json`、`regions/jp-okinawa-okinawa/projections/population.medium.json`、`regions/jp-okinawa-okinawa/projections/working_age_share.medium.json`、`regions/jp-osaka-osaka/projections/aging_rate.medium.json`、`regions/jp-osaka-osaka/projections/child_population_share.medium.json`、`regions/jp-osaka-osaka/projections/population.medium.json`、`regions/jp-osaka-osaka/projections/working_age_share.medium.json`、`regions/jp-osaka-sakai/projections/aging_rate.medium.json`、`regions/jp-osaka-sakai/projections/child_population_share.medium.json`、`regions/jp-osaka-sakai/projections/population.medium.json`、`regions/jp-osaka-sakai/projections/working_age_share.medium.json`、`regions/jp-saitama-saitama/projections/aging_rate.medium.json`、`regions/jp-saitama-saitama/projections/child_population_share.medium.json`、`regions/jp-saitama-saitama/projections/population.medium.json`、`regions/jp-saitama-saitama/projections/working_age_share.medium.json`、`regions/jp-shiga-otsu/projections/aging_rate.medium.json`、`regions/jp-shiga-otsu/projections/child_population_share.medium.json`、`regions/jp-shiga-otsu/projections/population.medium.json`、`regions/jp-shiga-otsu/projections/working_age_share.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/aging_rate.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/child_population_share.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/population.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/working_age_share.medium.json`、`regions/jp-shizuoka-shizuoka/projections/aging_rate.medium.json`、`regions/jp-shizuoka-shizuoka/projections/child_population_share.medium.json`、`regions/jp-shizuoka-shizuoka/projections/population.medium.json`、`regions/jp-shizuoka-shizuoka/projections/working_age_share.medium.json`、`regions/jp-tochigi-utsunomiya/projections/aging_rate.medium.json`、`regions/jp-tochigi-utsunomiya/projections/child_population_share.medium.json`、`regions/jp-tochigi-utsunomiya/projections/population.medium.json`、`regions/jp-tochigi-utsunomiya/projections/working_age_share.medium.json`、`regions/jp-tokyo-koto/projections/aging_rate.medium.json`、`regions/jp-tokyo-koto/projections/child_population_share.medium.json`、`regions/jp-tokyo-koto/projections/population.medium.json`、`regions/jp-tokyo-koto/projections/working_age_share.medium.json`、`regions/jp-tokyo-setagaya/projections/aging_rate.medium.json`、`regions/jp-tokyo-setagaya/projections/child_population_share.medium.json`、`regions/jp-tokyo-setagaya/projections/population.medium.json`、`regions/jp-tokyo-setagaya/projections/working_age_share.medium.json`、`regions/jp-tokyo-shinjuku/projections/aging_rate.medium.json`、`regions/jp-tokyo-shinjuku/projections/child_population_share.medium.json`、`regions/jp-tokyo-shinjuku/projections/population.medium.json`、`regions/jp-tokyo-shinjuku/projections/working_age_share.medium.json`、`regions/jp-wakayama-wakayama/projections/aging_rate.medium.json`、`regions/jp-wakayama-wakayama/projections/child_population_share.medium.json`、`regions/jp-wakayama-wakayama/projections/population.medium.json`、`regions/jp-wakayama-wakayama/projections/working_age_share.medium.json` |
| `un-wpp-2024` | United Nations, Department of Economic and Social Affairs, Population Division（国連経済社会局 人口部） | Creative Commons Attribution 3.0 IGO（CC BY 3.0 IGO） | 要確認 | 不明（置かない） | `countries/cn/projections/aging_rate.medium.json`、`countries/cn/projections/population.medium.json`、`countries/cn/projections/total_fertility_rate.medium.json`、`countries/cn/projections/working_age_share.medium.json`、`countries/de/projections/aging_rate.medium.json`、`countries/de/projections/population.medium.json`、`countries/de/projections/total_fertility_rate.medium.json`、`countries/de/projections/working_age_share.medium.json`、`countries/kr/projections/aging_rate.medium.json`、`countries/kr/projections/population.medium.json`、`countries/kr/projections/total_fertility_rate.medium.json`、`countries/kr/projections/working_age_share.medium.json`、`countries/us/projections/aging_rate.medium.json`、`countries/us/projections/population.medium.json`、`countries/us/projections/total_fertility_rate.medium.json`、`countries/us/projections/working_age_share.medium.json` |
| `jp-stat-population-estimates` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.aging_rate_before_1960`、`jp.population_before_1960` |
| `jp-stat-consumer-price-index` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp.cpi_before_1960` |
| `jp-jilpt-long-term-labour-statistics` | 独立行政法人 労働政策研究・研修機構（JILPT） | 労働政策研究・研修機構 サイトポリシー（無断の複製・転載は禁止） | 確認済み | 不可 | `jp.monthly_cash_earnings_before_1970` |
| `jp-stat-family-income-expenditure-survey-history` | 総務省統計局 | 公共データ利用規約（第1.0版）（PDL1.0）（総務省統計局「利用規約」） | 確認済み | 可 | `jp.household_consumption_cities_before_1963`、`jp.household_consumption_nonfarm_before_2000`、`jp.household_size_cities_before_1963`、`jp.household_size_nonfarm_before_2000` |
| `jp-nagano-city-pension-amounts` | 長野市 | 長野市ホームページ「著作権等」（無断の複製・転用は不可。私的使用・引用など著作権法上認められた場合を除く） | 確認済み | 不可 | `jp.old_age_pension` |
| `jp-mext-school-system-history` | 文部科学省（もとは文部省） | 公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約） | 確認済み | 可 | `jp-1943-student-mobilization`、`jp-1944-school-evacuation`、`jp-1947-new-junior-high-school` |
| `jp-national-archives-ayumi` | 国立公文書館 | 国立公文書館ウェブサイトの掲載情報（ページに「Copyright © NATIONAL ARCHIVES OF JAPAN. All Rights Reserved.」の表示） | 要確認 | 不明（置かない） | `jp-1938-national-mobilization-law`、`jp-1946-new-yen`、`jp-1947-local-autonomy-law` |
| `jp-jacar-weekly-report` | 国立公文書館 アジア歴史資料センター（JACAR） | アジア歴史資料センターのウェブサイトの掲載情報（年表の二次利用の条件の表示なし） | 要確認 | 不明（置かない） | `jp-1937-sino-japanese-war` |
| `jp-ndl-constitution-chronology` | 国立国会図書館 | 国立国会図書館ウェブサイトのコンテンツ利用規約（この電子展示会のコンテンツの転載は申込みが必要） | 確認済み | 不可 | `jp-1941-pacific-war`、`jp-1945-end-of-war` |
| `jp-mic-war-damage` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」） | 確認済み | 可 | `jp-01202-1945-air-raid`、`jp-08201-1945-air-raid`、`jp-13-1945-tokyo-air-raid`、`jp-14130-1945-air-raid`、`jp-23100-1945-air-raid`、`jp-27140-1945-sakai-air-raid`、`jp-27203-1945-toyonaka-air-raids`、`jp-28-1945-hanshin-air-raids`、`jp-30201-1945-wakayama-air-raid`、`jp-43100-1945-air-raid` |
| `jp-mic-designated-cities` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」） | 確認済み | 可 | `jp-01100-1972-designated-city`、`jp-04100-1989-designated-city`、`jp-11100-2003-designated-city`、`jp-12100-1992-designated-city`、`jp-14100-1956-designated-city`、`jp-14130-1972-designated-city`、`jp-14150-2010-designated-city`、`jp-15100-2007-designated-city`、`jp-22100-2005-designated-city`、`jp-22130-2007-designated-city`、`jp-23100-1956-designated-city`、`jp-26100-1956-designated-city`、`jp-27100-1956-designated-city`、`jp-27140-2006-designated-city`、`jp-28100-1956-designated-city`、`jp-33100-2009-designated-city`、`jp-34100-1980-designated-city`、`jp-40100-1963-designated-city`、`jp-40130-1972-designated-city`、`jp-43100-2012-designated-city` |
| `jp-stat-municipal-changes` | 総務省統計局 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp-27321-1977-toyono-town-founded` |
| `jp-hyogo-municipal-indicators` | 兵庫県 | CC BY 4.0（Creative Commons Attribution 4.0 International）（兵庫県オープンデータカタログ。掲載ページの表示は CC BY 2.1 JP） | 確認済み | 可 | `jp-28202.households`、`jp-28202.population`、`jp-28206.households`、`jp-28206.population`、`jp-28207.households`、`jp-28207.population`、`jp-28217.households`、`jp-28217.population`、`jp-28219.households`、`jp-28219.population`、`jp-28301.households`、`jp-28301.population` |
| `jp-hyogo-population-estimates` | 兵庫県 | CC BY 2.1 JP（Creative Commons 表示 2.1 日本） | 確認済み | 可 | `jp-28100.households`、`jp-28100.population`、`jp-28202.households`、`jp-28202.population`、`jp-28204.households`、`jp-28204.population`、`jp-28206.households`、`jp-28206.population`、`jp-28207.households`、`jp-28207.population`、`jp-28217.households`、`jp-28217.population`、`jp-28219.households`、`jp-28219.population`、`jp-28301.households`、`jp-28301.population` |
| `jp-hyogo-website` | 兵庫県 | 兵庫県ホームページ「リンク・著作権・免責事項」（無断の複製・転用は不可。引用など著作権法上認められた場合を除く） | 確認済み | 不可 | `jp-28214-2003-familyland-closed`、`jp-28219-1995-earthquake-damage`、`jp-28219.earthquake_houses_destroyed`、`jp-28219.earthquake_houses_half_destroyed`、`jp-28301-1995-earthquake-damage`、`jp-28301.earthquake_houses_destroyed`、`jp-28301.earthquake_houses_half_destroyed` |
| `jp-nishinomiya-statistical-book` | 兵庫県西宮市 | CC BY 2.1 JP（Creative Commons 表示 2.1 日本） | 確認済み | 可 | `jp-28204-1925-nishinomiya-city-founded`、`jp-28204.households`、`jp-28204.population` |
| `jp-osaka-city-census-trend` | 大阪府大阪市 | 大阪市ホームページ「著作権・免責」の利用ルール（複製・公衆送信・翻案・商用利用が可能。出典の記載が必要） | 確認済み | 可 | `jp-27100-1965-population-peak`、`jp-27100.households`、`jp-27100.population` |
| `jp-toyonaka-statistical-book` | 大阪府豊中市 | CC BY 4.0（Creative Commons 表示 4.0 国際） | 確認済み | 可 | `jp-27203-1936-toyonaka-city-founded`、`jp-27203.households`、`jp-27203.population` |
| `jp-settsu-statistical-book` | 大阪府摂津市 | CC BY 4.0（Creative Commons 表示 4.0 国際） | 確認済み | 可 | `jp-27224.households`、`jp-27224.population` |
| `jp-mic-local-autonomy-history` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」） | 確認済み | 可 | `jp-1947-local-autonomy-law` |
| `jp-mic-municipal-finance` | 総務省 | 公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」） | 確認済み | 可 | `jp-01100.ordinary_account_expenditure`、`jp-01100.ordinary_account_revenue`、`jp-01202.ordinary_account_expenditure`、`jp-01202.ordinary_account_revenue`、`jp-01204.ordinary_account_expenditure`、`jp-01204.ordinary_account_revenue`、`jp-04100.ordinary_account_expenditure`、`jp-04100.ordinary_account_revenue`、`jp-08201.ordinary_account_expenditure`、`jp-08201.ordinary_account_revenue`、`jp-09201.ordinary_account_expenditure`、`jp-09201.ordinary_account_revenue`、`jp-10201.ordinary_account_expenditure`、`jp-10201.ordinary_account_revenue`、`jp-11100.ordinary_account_expenditure`、`jp-11100.ordinary_account_revenue`、`jp-12100.ordinary_account_expenditure`、`jp-12100.ordinary_account_revenue`、`jp-13104.ordinary_account_expenditure`、`jp-13104.ordinary_account_revenue`、`jp-13108.ordinary_account_expenditure`、`jp-13108.ordinary_account_revenue`、`jp-13112.ordinary_account_expenditure`、`jp-13112.ordinary_account_revenue`、`jp-14100.ordinary_account_expenditure`、`jp-14100.ordinary_account_revenue`、`jp-14130.ordinary_account_expenditure`、`jp-14130.ordinary_account_revenue`、`jp-14150.ordinary_account_expenditure`、`jp-14150.ordinary_account_revenue`、`jp-15100.ordinary_account_expenditure`、`jp-15100.ordinary_account_revenue`、`jp-22100.ordinary_account_expenditure`、`jp-22100.ordinary_account_revenue`、`jp-22130.ordinary_account_expenditure`、`jp-22130.ordinary_account_revenue`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-25201.ordinary_account_expenditure`、`jp-25201.ordinary_account_revenue`、`jp-26100.ordinary_account_expenditure`、`jp-26100.ordinary_account_revenue`、`jp-26204.ordinary_account_expenditure`、`jp-26204.ordinary_account_revenue`、`jp-26206.ordinary_account_expenditure`、`jp-26206.ordinary_account_revenue`、`jp-26207.ordinary_account_expenditure`、`jp-26207.ordinary_account_revenue`、`jp-26208.ordinary_account_expenditure`、`jp-26208.ordinary_account_revenue`、`jp-26209.ordinary_account_expenditure`、`jp-26209.ordinary_account_revenue`、`jp-26210.ordinary_account_expenditure`、`jp-26210.ordinary_account_revenue`、`jp-26211.ordinary_account_expenditure`、`jp-26211.ordinary_account_revenue`、`jp-27100.ordinary_account_expenditure`、`jp-27100.ordinary_account_revenue`、`jp-27140.ordinary_account_expenditure`、`jp-27140.ordinary_account_revenue`、`jp-27203.ordinary_account_expenditure`、`jp-27203.ordinary_account_revenue`、`jp-27204.ordinary_account_expenditure`、`jp-27204.ordinary_account_revenue`、`jp-27205.ordinary_account_expenditure`、`jp-27205.ordinary_account_revenue`、`jp-27207.ordinary_account_expenditure`、`jp-27207.ordinary_account_revenue`、`jp-27211.ordinary_account_expenditure`、`jp-27211.ordinary_account_revenue`、`jp-27220.ordinary_account_expenditure`、`jp-27220.ordinary_account_revenue`、`jp-27224.ordinary_account_expenditure`、`jp-27224.ordinary_account_revenue`、`jp-27301.ordinary_account_expenditure`、`jp-27301.ordinary_account_revenue`、`jp-27321.ordinary_account_expenditure`、`jp-27321.ordinary_account_revenue`、`jp-27322.ordinary_account_expenditure`、`jp-27322.ordinary_account_revenue`、`jp-28100.ordinary_account_expenditure`、`jp-28100.ordinary_account_revenue`、`jp-28202.ordinary_account_expenditure`、`jp-28202.ordinary_account_revenue`、`jp-28204.ordinary_account_expenditure`、`jp-28204.ordinary_account_revenue`、`jp-28206.ordinary_account_expenditure`、`jp-28206.ordinary_account_revenue`、`jp-28207.ordinary_account_expenditure`、`jp-28207.ordinary_account_revenue`、`jp-28217.ordinary_account_expenditure`、`jp-28217.ordinary_account_revenue`、`jp-28219.ordinary_account_expenditure`、`jp-28219.ordinary_account_revenue`、`jp-28301.ordinary_account_expenditure`、`jp-28301.ordinary_account_revenue`、`jp-29201.ordinary_account_expenditure`、`jp-29201.ordinary_account_revenue`、`jp-30201.ordinary_account_expenditure`、`jp-30201.ordinary_account_revenue`、`jp-33100.ordinary_account_expenditure`、`jp-33100.ordinary_account_revenue`、`jp-34100.ordinary_account_expenditure`、`jp-34100.ordinary_account_revenue`、`jp-40100.ordinary_account_expenditure`、`jp-40100.ordinary_account_revenue`、`jp-40130.ordinary_account_expenditure`、`jp-40130.ordinary_account_revenue`、`jp-40203.ordinary_account_expenditure`、`jp-40203.ordinary_account_revenue`、`jp-43100.ordinary_account_expenditure`、`jp-43100.ordinary_account_revenue`、`jp-43216.ordinary_account_expenditure`、`jp-43216.ordinary_account_revenue`、`jp-43403.ordinary_account_expenditure`、`jp-43403.ordinary_account_revenue`、`jp-43404.ordinary_account_expenditure`、`jp-43404.ordinary_account_revenue`、`jp-47201.ordinary_account_expenditure`、`jp-47201.ordinary_account_revenue`、`jp-47211.ordinary_account_expenditure`、`jp-47211.ordinary_account_revenue` |
| `jp-mic-local-finance-survey` | 総務省 | 政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp-01100.ordinary_account_expenditure`、`jp-01100.ordinary_account_revenue`、`jp-01202.ordinary_account_expenditure`、`jp-01202.ordinary_account_revenue`、`jp-01204.ordinary_account_expenditure`、`jp-01204.ordinary_account_revenue`、`jp-04100.ordinary_account_expenditure`、`jp-04100.ordinary_account_revenue`、`jp-08201.ordinary_account_expenditure`、`jp-08201.ordinary_account_revenue`、`jp-09201.ordinary_account_expenditure`、`jp-09201.ordinary_account_revenue`、`jp-10201.ordinary_account_expenditure`、`jp-10201.ordinary_account_revenue`、`jp-11100.ordinary_account_expenditure`、`jp-11100.ordinary_account_revenue`、`jp-12100.ordinary_account_expenditure`、`jp-12100.ordinary_account_revenue`、`jp-13104.ordinary_account_expenditure`、`jp-13104.ordinary_account_revenue`、`jp-13108.ordinary_account_expenditure`、`jp-13108.ordinary_account_revenue`、`jp-13112.ordinary_account_expenditure`、`jp-13112.ordinary_account_revenue`、`jp-14100.ordinary_account_expenditure`、`jp-14100.ordinary_account_revenue`、`jp-14130.ordinary_account_expenditure`、`jp-14130.ordinary_account_revenue`、`jp-14150.ordinary_account_expenditure`、`jp-14150.ordinary_account_revenue`、`jp-15100.ordinary_account_expenditure`、`jp-15100.ordinary_account_revenue`、`jp-22100.ordinary_account_expenditure`、`jp-22100.ordinary_account_revenue`、`jp-22130.ordinary_account_expenditure`、`jp-22130.ordinary_account_revenue`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-25201.ordinary_account_expenditure`、`jp-25201.ordinary_account_revenue`、`jp-26100.ordinary_account_expenditure`、`jp-26100.ordinary_account_revenue`、`jp-26204.ordinary_account_expenditure`、`jp-26204.ordinary_account_revenue`、`jp-26206.ordinary_account_expenditure`、`jp-26206.ordinary_account_revenue`、`jp-26207.ordinary_account_expenditure`、`jp-26207.ordinary_account_revenue`、`jp-26208.ordinary_account_expenditure`、`jp-26208.ordinary_account_revenue`、`jp-26209.ordinary_account_expenditure`、`jp-26209.ordinary_account_revenue`、`jp-26210.ordinary_account_expenditure`、`jp-26210.ordinary_account_revenue`、`jp-26211.ordinary_account_expenditure`、`jp-26211.ordinary_account_revenue`、`jp-27100.ordinary_account_expenditure`、`jp-27100.ordinary_account_revenue`、`jp-27140.ordinary_account_expenditure`、`jp-27140.ordinary_account_revenue`、`jp-27203.ordinary_account_expenditure`、`jp-27203.ordinary_account_revenue`、`jp-27204.ordinary_account_expenditure`、`jp-27204.ordinary_account_revenue`、`jp-27205.ordinary_account_expenditure`、`jp-27205.ordinary_account_revenue`、`jp-27207.ordinary_account_expenditure`、`jp-27207.ordinary_account_revenue`、`jp-27211.ordinary_account_expenditure`、`jp-27211.ordinary_account_revenue`、`jp-27220.ordinary_account_expenditure`、`jp-27220.ordinary_account_revenue`、`jp-27224.ordinary_account_expenditure`、`jp-27224.ordinary_account_revenue`、`jp-27301.ordinary_account_expenditure`、`jp-27301.ordinary_account_revenue`、`jp-27321.ordinary_account_expenditure`、`jp-27321.ordinary_account_revenue`、`jp-27322.ordinary_account_expenditure`、`jp-27322.ordinary_account_revenue`、`jp-28100.ordinary_account_expenditure`、`jp-28100.ordinary_account_revenue`、`jp-28202.ordinary_account_expenditure`、`jp-28202.ordinary_account_revenue`、`jp-28204.ordinary_account_expenditure`、`jp-28204.ordinary_account_revenue`、`jp-28206.ordinary_account_expenditure`、`jp-28206.ordinary_account_revenue`、`jp-28207.ordinary_account_expenditure`、`jp-28207.ordinary_account_revenue`、`jp-28217.ordinary_account_expenditure`、`jp-28217.ordinary_account_revenue`、`jp-28219.ordinary_account_expenditure`、`jp-28219.ordinary_account_revenue`、`jp-28301.ordinary_account_expenditure`、`jp-28301.ordinary_account_revenue`、`jp-29201.ordinary_account_expenditure`、`jp-29201.ordinary_account_revenue`、`jp-30201.ordinary_account_expenditure`、`jp-30201.ordinary_account_revenue`、`jp-33100.ordinary_account_expenditure`、`jp-33100.ordinary_account_revenue`、`jp-34100.ordinary_account_expenditure`、`jp-34100.ordinary_account_revenue`、`jp-40100.ordinary_account_expenditure`、`jp-40100.ordinary_account_revenue`、`jp-40130.ordinary_account_expenditure`、`jp-40130.ordinary_account_revenue`、`jp-40203.ordinary_account_expenditure`、`jp-40203.ordinary_account_revenue`、`jp-43100.ordinary_account_expenditure`、`jp-43100.ordinary_account_revenue`、`jp-43216.ordinary_account_expenditure`、`jp-43216.ordinary_account_revenue`、`jp-43403.ordinary_account_expenditure`、`jp-43403.ordinary_account_revenue`、`jp-43404.ordinary_account_expenditure`、`jp-43404.ordinary_account_revenue`、`jp-47201.ordinary_account_expenditure`、`jp-47201.ordinary_account_revenue`、`jp-47211.ordinary_account_expenditure`、`jp-47211.ordinary_account_revenue` |
| `jp-amagasaki-website` | 兵庫県尼崎市 | 尼崎市ホームページの掲載情報（ページに「All Rights Reserved」の表示。二次利用の条件は未確認） | 要確認 | 不明（置かない） | `jp-28202-1916-amagasaki-city-founded` |
| `jp-nishinomiya-website` | 兵庫県西宮市 | 西宮市ホームページ「サイトポリシー」（無断の複製・転用は不可。引用など著作権法上認められた場合を除く） | 確認済み | 不可 | `jp-28204-1925-nishinomiya-city-founded`、`jp-28204-1963-education-residential-city`、`jp-28204-1986-nishinomiya-najio-station`、`jp-28204-2019-factories-closed`、`jp-28214-1981-fukuchiyama-line-double-track` |
| `jp-ashiya-website` | 兵庫県芦屋市 | 芦屋市ホームページの利用条件（商用の複製と、許可のない改変は不可） | 確認済み | 不可 | `jp-28206-1940-ashiya-city-founded`、`jp-28206-1951-international-residential-city` |
| `jp-itami-website` | 兵庫県伊丹市 | 伊丹市ホームページの掲載情報（ページに「All Rights Reserved」の表示。二次利用の条件は未確認） | 要確認 | 不明（置かない） | `jp-28207-1940-itami-city-founded`、`jp-28207-1964-airport-jets`、`jp-28207-1968-hankyu-itami-elevated`、`jp-28207-1981-fukuchiyama-line-double-track`、`jp-28214-1981-fukuchiyama-line-double-track` |
| `jp-kawanishi-website` | 兵庫県川西市 | 川西市「サイトポリシー」（許可のない二次利用は不可） | 確認済み | 不可 | `jp-28217-1954-kawanishi-city-founded`、`jp-28217-1970-population-boom`、`jp-28217-2005-leather-industry-ends` |
| `jp-kobe-statistical-book` | 兵庫県神戸市 | 神戸市ウェブサイト利用規約（政府標準利用規約 第2.0版に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp-28100.households`、`jp-28100.population`、`jp-28100.population_before_1950` |
| `jp-kyoto-population-estimates` | 京都府京都市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-26100.households`、`jp-26100.population`、`jp-26100.population_before_1950` |
| `jp-kobe-website` | 兵庫県神戸市 | 神戸市ウェブサイト利用規約（政府標準利用規約 第2.0版に準拠、CC BY 4.0 と互換） | 確認済み | 可 | `jp-28100-1889-kobe-city-founded`、`jp-28100-1945-kobe-air-raid`、`jp-28100-1981-portopia`、`jp-28100-2006-kobe-airport` |
| `jp-kobe-transport-website` | 神戸市交通局 | 神戸市交通局ホームページの掲載情報（このサイトには利用規約のページが見当たらない） | 要確認 | 不明（置かない） | `jp-28100-1971-tram-abolished`、`jp-28100-1977-subway-seishin` |
| `jp-kyoto-website` | 京都府京都市 | 京都市「著作権・リンク等」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-26100-1889-kyoto-city-founded`、`jp-26100-1931-city-expansion`、`jp-26100-1945-umamachi-air-raid`、`jp-26100-1971-kyo-yuzen-peak`、`jp-26100-1978-tram-abolished`、`jp-26100-1981-subway-karasuma`、`jp-26100-1994-world-heritage`、`jp-26100-1997-climate-conference`、`jp-26100-2005-keihoku-merger`、`jp-26100-2007-landscape-policy` |
| `jp-uji-website` | 京都府宇治市 | 京都府宇治市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-26204-1951-uji-city-founded`、`jp-26204-1953-flood`、`jp-26204-1964-amagase-dam`、`jp-26204-1994-world-heritage`、`jp-26204-2005-venture-factory` |
| `jp-kameoka-website` | 京都府亀岡市 | 京都府亀岡市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-26206-1955-kameoka-city-founded`、`jp-26206-1959-shino-merger`、`jp-26206-2010-sagano-line`、`jp-26206-2021-plastic-bag-ban` |
| `jp-joyo-website` | 京都府城陽市 | 京都府城陽市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-26207-1951-joyo-town`、`jp-26207-1972-joyo-city-founded`、`jp-26207-1985-population` |
| `jp-muko-website` | 京都府向日市 | 京都府向日市ホームページ「サイト利用案内」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-26208-1950-keirin`、`jp-26208-1955-nagaoka-palace`、`jp-26208-1967-mukodai`、`jp-26208-1972-muko-city-founded` |
| `jp-nagaokakyo-website` | 京都府長岡京市 | 京都府長岡京市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-26209-1954-excavation`、`jp-26209-1959-factories-arrive`、`jp-26209-1961-merger-dispute`、`jp-26209-1972-nagaokakyo-city-founded`、`jp-26209-2013-nishiyama-tennozan` |
| `jp-yawata-website` | 京都府八幡市 | 京都府八幡市ホームページ「著作権・リンク等」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-26210-1972-otokoyama-danchi`、`jp-26210-1977-yawata-city-founded`、`jp-26210-1988-sewaritei`、`jp-26210-1999-iwata-industrial-park` |
| `jp-kyotanabe-website` | 京都府京田辺市 | 京都府京田辺市ホームページ「サイトポリシー」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-26211-1951-tanabe-town`、`jp-26211-1986-doshisha`、`jp-26211-1997-kyotanabe-city-founded` |
| `jp-otsu-website` | 滋賀県大津市 | 滋賀県大津市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-25201-1898-otsu-city-founded`、`jp-25201-1927-toyo-rayon`、`jp-25201-1955-textiles-to-appliances`、`jp-25201-1967-seta-katata-merger`、`jp-25201-2006-shiga-merger` |
| `jp-nara-website` | 奈良県奈良市 | 奈良県奈良市ホームページ「リンク・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-29201-1898-nara-city-founded`、`jp-29201-1950-cultural-tourism-city`、`jp-29201-1998-world-heritage`、`jp-29201-2005-merger` |
| `jp-wakayama-website` | 和歌山県和歌山市 | 和歌山県和歌山市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-30201-1889-wakayama-city-founded` |
| `jp-kumamoto-website` | 熊本県熊本市 | 熊本県熊本市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-43100-1889-kumamoto-city-founded`、`jp-43100-1949-aircraft-factory-to-farm-machines`、`jp-43100-1953-flood` |
| `jp-ozu-town-kumamoto-website` | 熊本県大津町 | 熊本県大津町ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-43403-1956-ozu-town-founded`、`jp-43403-1976-honda-kumamoto`、`jp-43403-1980-flood`、`jp-43403-1988-chukaku-industrial-park` |
| `jp-kikuyo-website` | 熊本県菊陽町 | 熊本県菊陽町ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-43404-1955-kikuyo-village-founded`、`jp-43404-2024-jasm-fab-opened` |
| `jp-koshi-website` | 熊本県合志市 | 熊本県合志市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-43216-1971-city-planning`、`jp-43216-2006-koshi-city-founded`、`jp-43216-2016-earthquake`、`jp-43216-2023-sony-chip-plant` |
| `jp-mito-website` | 茨城県水戸市 | 茨城県水戸市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-08201-1889-mito-city-founded`、`jp-08201-2005-uchihara-merger`、`jp-08201-2020-core-city` |
| `jp-utsunomiya-website` | 栃木県宇都宮市 | 栃木県宇都宮市ホームページ「著作権・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-09201-1896-utsunomiya-city-founded`、`jp-09201-1945-utsunomiya-air-raid`、`jp-09201-1960-industrial-parks`、`jp-09201-1984-technopolis` |
| `jp-maebashi-website` | 群馬県前橋市 | 群馬県前橋市ホームページ「ホームページについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-10201-1892-maebashi-city-founded`、`jp-10201-1945-maebashi-air-raid`、`jp-10201-1960-factory-attraction`、`jp-10201-2004-merger` |
| `jp-saitama-city-website` | 埼玉県さいたま市 | 埼玉県さいたま市ホームページ「当サイトについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-11100-2001-saitama-city-founded`、`jp-11100-2003-designated-city`、`jp-11100-2005-iwatsuki` |
| `jp-chiba-website` | 千葉県千葉市 | 千葉県千葉市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-12100-1921-chiba-city-founded`、`jp-12100-1945-chiba-air-raid`、`jp-12100-1953-kawasaki-steel-chiba` |
| `jp-shinjuku-website` | 東京都新宿区 | 東京都新宿区ホームページ「本ホームページについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-13104-1947-shinjuku-ward-founded`、`jp-13104-1977-printing-and-dyeing` |
| `jp-koto-website` | 東京都江東区 | 東京都江東区ホームページ「著作権・リンクについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-13108-1945-air-raid`、`jp-13108-1947-koto-ward-founded`、`jp-13108-1971-garbage-war`、`jp-13108-2002-toyosu-shipyard-closed`、`jp-13108-2018-toyosu-market` |
| `jp-setagaya-website` | 東京都世田谷区 | 東京都世田谷区ホームページ「著作権・リンク・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-13112-1932-setagaya-ward-founded`、`jp-13112-1936-setagaya-present-area`、`jp-13112-1969-tamaden`、`jp-13112-1969-tamagawa-takashimaya` |
| `jp-yokohama-website` | 神奈川県横浜市 | 神奈川県横浜市ホームページ「サイトポリシー」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-14100-1889-yokohama-city-founded`、`jp-14100-1945-yokohama-air-raid`、`jp-14100-1972-subway-opened`、`jp-14100-1983-minato-mirai` |
| `jp-kawasaki-website` | 神奈川県川崎市 | 神奈川県川崎市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-14130-1924-kawasaki-city-founded`、`jp-14130-1972-designated-city`、`jp-14130-1972-pollution-ordinance`、`jp-14130-2023-jfe-blast-furnace` |
| `jp-sagamihara-website` | 神奈川県相模原市 | 神奈川県相模原市ホームページ「このサイトについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-14150-1954-sagamihara-city-founded`、`jp-14150-1955-factory-attraction`、`jp-14150-2007-merger`、`jp-14150-2010-designated-city` |
| `jp-fukuoka-website` | 福岡県福岡市 | 福岡県福岡市ホームページ「リンク・著作権等」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-40130-1889-fukuoka-city-founded`、`jp-40130-1945-fukuoka-air-raid`、`jp-40130-1972-designated-city`、`jp-40130-1975-shinkansen-hakata`、`jp-40130-1978-water-shortage`、`jp-40130-1981-subway-opened`、`jp-40130-1996-canal-city` |
| `jp-kitakyushu-website` | 福岡県北九州市 | 福岡県北九州市ホームページ「リンク・著作権」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-40100-1963-designated-city`、`jp-40100-1963-kitakyushu-city-founded`、`jp-40100-1966-dokai-bay`、`jp-40100-1990-space-world`、`jp-40100-1997-eco-town` |
| `jp-kurume-website` | 福岡県久留米市 | 福岡県久留米市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-40203-1889-kurume-city-founded`、`jp-40203-1931-bridgestone`、`jp-40203-1945-air-raid`、`jp-40203-2005-merger` |
| `jp-sapporo-website` | 北海道札幌市 | 北海道札幌市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-01100-1922-sapporo-city-founded`、`jp-01100-1971-subway-opened`、`jp-01100-1972-winter-olympics`、`jp-01100-1993-sapporo-factory` |
| `jp-hakodate-website` | 北海道函館市 | 北海道函館市ホームページ「著作権・免責事項・リンク」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-01202-1922-hakodate-city-founded`、`jp-01202-1934-hakodate-fire`、`jp-01202-1988-seikan-tunnel`、`jp-01202-2016-hokkaido-shinkansen` |
| `jp-asahikawa-website` | 北海道旭川市 | 北海道旭川市ホームページ「旭川市ホームページについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-01204-1922-asahikawa-city-founded`、`jp-01204-1940-kokusaku-pulp`、`jp-01204-1967-asahiyama-zoo`、`jp-01204-1972-kaimono-koen` |
| `jp-naha-website` | 沖縄県那覇市 | 沖縄県那覇市ホームページ「ホームページ利用規約」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-47201-1921-naha-city-founded`、`jp-47201-1944-naha-air-raid`、`jp-47201-1957-mawashi-merger` |
| `jp-okinawa-city-website` | 沖縄県沖縄市 | 沖縄県沖縄市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-47-1972-okinawa-reversion`、`jp-47211-1974-okinawa-city-founded`、`jp-47211-2021-arena` |
| `jp-sendai-website` | 宮城県仙台市 | 宮城県仙台市ホームページ「著作権・リンク・免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-04100-1889-sendai-city-founded`、`jp-04100-1945-sendai-air-raid`、`jp-04100-1964-new-industrial-city`、`jp-04100-1978-miyagi-earthquake`、`jp-04100-1987-subway-opened`、`jp-04100-1989-designated-city`、`jp-04100-2011-east-japan-earthquake` |
| `jp-nagoya-website` | 愛知県名古屋市 | 愛知県名古屋市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-2000-large-store-law-abolished`、`jp-23100-1889-nagoya-city-founded`、`jp-23100-1957-subway-opened`、`jp-23100-1959-ise-bay-typhoon`、`jp-23100-1963-factory-workers-peak`、`jp-23100-2005-aichi-expo` |
| `jp-hiroshima-website` | 広島県広島市 | 広島県広島市ホームページ「免責事項」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-34100-1889-hiroshima-city-founded`、`jp-34100-1944-mitsubishi-hiroshima`、`jp-34100-1945-atomic-bomb`、`jp-34100-1949-peace-memorial-city-law`、`jp-34100-1994-astram-line`、`jp-34100-2014-landslide` |
| `jp-niigata-website` | 新潟県新潟市 | 新潟県新潟市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-15100-1889-niigata-city-founded`、`jp-15100-1955-niigata-fire`、`jp-15100-1963-new-industrial-city`、`jp-15100-1964-niigata-earthquake`、`jp-15100-1965-niigata-minamata`、`jp-15100-1982-joetsu-shinkansen`、`jp-15100-2007-designated-city` |
| `jp-shizuoka-website` | 静岡県静岡市 | 静岡県静岡市ホームページ「著作権・リンク」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-22100-1889-shizuoka-city-founded`、`jp-22100-2003-shimizu-merger`、`jp-22100-2005-designated-city` |
| `jp-hamamatsu-website` | 静岡県浜松市 | 静岡県浜松市ホームページ「サイトポリシー」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-22130-1911-hamamatsu-city-founded`、`jp-22130-1945-hamamatsu-air-raid`、`jp-22130-1946-motorcycles`、`jp-22130-2005-merger` |
| `jp-okayama-website` | 岡山県岡山市 | 岡山県岡山市ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-33100-1889-okayama-city-founded`、`jp-33100-1945-okayama-air-raid`、`jp-33100-1953-factory-ordinance`、`jp-33100-1972-sanyo-shinkansen`、`jp-33100-2009-designated-city` |
| `jp-kyoto-pref-website` | 京都府 | 京都府ホームページ「著作権・リンク等」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-26-1953-minami-yamashiro-flood`、`jp-26-1987-gakken-city-law`、`jp-26-2015-kyoto-jukan-expressway`、`jp-26207-2017-shin-meishin` |
| `jp-shiga-pref-website` | 滋賀県 | 滋賀県ホームページ「著作権・リンクについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-25-1964-biwako-bridge`、`jp-25-1980-lake-biwa-ordinance` |
| `jp-okinawa-archives` | 沖縄県公文書館 | 沖縄県公文書館ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-47-1972-okinawa-reversion`、`jp-47211-1970-koza-riot` |
| `jp-tokyo-metro-website` | 東京都 | 東京都ホームページ「著作権・リンクについて」（無断での複製・転載は不可） | 確認済み | 不可 | `jp-13-1952-ward-mayor-appointed`、`jp-13-1964-olympics`、`jp-13-1975-ward-mayor-elected`、`jp-13104-1991-tokyo-metropolitan-government` |
| `jp-jma-weather-disasters` | 気象庁 | 公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて） | 確認済み | 可 | `jp-01-1954-toyamaru`、`jp-09-1947-kathleen`、`jp-09-1998-nasu-flood`、`jp-10-1947-kathleen`、`jp-11-1947-kathleen`、`jp-12-2019-boso-typhoon`、`jp-14-1999-kurokura-river`、`jp-15-1963-heavy-snow`、`jp-22-1958-kanogawa-typhoon`、`jp-22-2021-atami-debris-flow`、`jp-23-1959-isewan-typhoon`、`jp-23-2000-tokai-heavy-rain`、`jp-29-2011-kii-flood`、`jp-30-1953-kishu-flood`、`jp-30-2011-kii-flood`、`jp-34-1945-makurazaki-typhoon`、`jp-34-1999-june-heavy-rain`、`jp-43-1953-june-flood`、`jp-43-2020-july-heavy-rain` |
| `jp-jma-earthquake-table` | 気象庁 | 公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて） | 確認済み | 可 | `jp-01-1993-southwest-offshore-earthquake`、`jp-01-2018-iburi-earthquake`、`jp-04-2008-iwate-miyagi-earthquake`、`jp-15-2004-chuetsu-earthquake`、`jp-15-2007-chuetsu-oki-earthquake`、`jp-23-1945-mikawa-earthquake`、`jp-30-1946-nankai-earthquake`、`jp-40-2005-fukuoka-west-offshore-earthquake` |
| `jp-bunka-world-heritage` | 文化庁 | 公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約） | 確認済み | 可 | `jp-01-2005-shiretoko-world-heritage`、`jp-09-1999-nikko-world-heritage`、`jp-10-2014-tomioka-world-heritage`、`jp-15-2024-sado-world-heritage`、`jp-22-2013-fuji-world-heritage`、`jp-28-1993-himeji-castle-world-heritage`、`jp-29-1993-horyuji-world-heritage`、`jp-30-2004-kii-world-heritage`、`jp-34-1996-world-heritage`、`jp-40-2017-okinoshima-world-heritage`、`jp-47-2000-gusuku-world-heritage` |
| `jp-mext-nuclear-damage` | 文部科学省 | 公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約） | 確認済み | 可 | `jp-08-1999-jco-accident` |
| `jp-moe-white-paper` | 環境省 | 公共データ利用規約（第1.0版）（PDL1.0）（環境省ホームページ「利用規約・免責事項・著作権」） | 確認済み | 可 | `jp-43-1956-minamata-disease` |
| `jp-miyagi-pref-website` | 宮城県 | 宮城県ホームページ「リンク・著作権・免責事項」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-04-2011-great-east-japan-earthquake`、`jp-04100-1964-new-industrial-city` |
| `jp-saitama-pref-website` | 埼玉県 | 埼玉県ホームページ「著作権・リンクについて」（許可のない転載は不可） | 確認済み | 不可 | `jp-11-1970-population-growth`、`jp-11-1982-shinkansen` |
| `jp-kanagawa-pref-website` | 神奈川県 | 神奈川県ホームページ「サイトポリシー」（著作権法で認められた範囲の利用。出典の記載が必要） | 確認済み | 不可 | `jp-14-1947-sagami-dam`、`jp-14-2006-second-largest-population` |
| `jp-okinawa-pref-website` | 沖縄県 | 沖縄県ホームページ「サイトの免責事項・著作権・リンク・バナー」（無断での転用は不可） | 確認済み | 不可 | `jp-47-2019-shuri-castle-fire` |
| `jp-tsukuba-website` | 茨城県つくば市 | つくば市ホームページ「著作権」（営利目的の複製・改変は不可） | 確認済み | 不可 | `jp-08-1985-tsukuba-expo` |
| `jp-nose-website` | 大阪府能勢町 | 能勢町ホームページ「著作権について」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27322-1997-dioxin`、`jp-27322-2016-school-merger` |
| `jp-omuta-miike-coalmines` | 福岡県大牟田市 | 大牟田の近代化産業遺産ホームページの掲載情報（利用条件のページをまだ確認できていない） | 要確認 | 不明（置かない） | `jp-40-1960-miike-dispute`、`jp-40-1963-mikawa-mine-explosion`、`jp-40-1997-miike-closure` |
| `jp-osaka-city-website` | 大阪府大阪市 | 大阪市ホームページ「著作権・免責」の利用ルール（複製・公衆送信・翻案・商用利用が可能。出典の記載が必要） | 確認済み | 可 | `jp-26100-1956-designated-city`、`jp-27100-1889-osaka-city-founded`、`jp-27100-1925-great-osaka`、`jp-27100-1933-midosuji-line`、`jp-27100-1956-designated-city`、`jp-27100-1985-factories-peak`、`jp-28100-1956-designated-city` |
| `jp-suita-website` | 大阪府吹田市 | 吹田市「著作権について」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27-1962-senri-new-town`、`jp-27-1970-osaka-expo`、`jp-27205-1940-suita-city-founded`、`jp-27205-1970-midosuji-line-esaka`、`jp-27205-1984-suita-yard-closed`、`jp-27205-2020-core-city` |
| `jp-ikeda-website` | 大阪府池田市 | 池田市「著作権について」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27204-1939-ikeda-city-founded`、`jp-27204-1945-air-raids`、`jp-27204-1961-ricoh-daihatsu-plants`、`jp-27204-1972-fushiodai`、`jp-27204-1981-ricoh-chips` |
| `jp-takatsuki-website` | 大阪府高槻市 | 高槻市「著作権について」（無断使用・無断転載は不可） | 確認済み | 不可 | `jp-27207-1943-takatsuki-city-founded`、`jp-27207-1963-population`、`jp-27207-1973-takatsuki-population-boom`、`jp-27207-2003-core-city` |
| `jp-ibaraki-website` | 大阪府茨木市 | 茨木市「著作権・リンク」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27211-1948-ibaraki-city-founded`、`jp-27211-1967-heavy-rain`、`jp-27211-1970-expo-gateway` |
| `jp-minoh-website` | 大阪府箕面市 | 箕面市「このサイトの使い方・考え方」（文章は出所を明示すれば転載できる。画像は不可） | 確認済み | 不可 | `jp-27203-1990-osaka-monorail`、`jp-27205-1970-midosuji-line-esaka`、`jp-27220-1948-merger`、`jp-27220-1956-minoh-city-founded`、`jp-27220-1968-semba-textile-wholesalers`、`jp-27220-2024-kita-osaka-kyuko-extension` |
| `jp-settsu-website` | 大阪府摂津市 | 摂津市「著作権について」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27224-1964-shinkansen-yard`、`jp-27224-1966-settsu-city-founded`、`jp-27224-1997-osaka-monorail-settsu` |
| `jp-shimamoto-website` | 大阪府島本町 | 島本町「著作権」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27301-1940-shimamoto-town-founded`、`jp-27301-1964-sumitomo-special-metals`、`jp-27301-1967-heavy-rain`、`jp-27301-1987-population`、`jp-27301-2008-jr-shimamoto-station` |
| `jp-osaka-pref-website` | 大阪府 | 大阪府「このサイトのご利用について」（無断使用・無断転載は不可） | 確認済み | 不可 | `jp-27-1962-senri-new-town`、`jp-27203-1990-osaka-monorail`、`jp-27211-2007-saito-monorail`、`jp-27224-1997-osaka-monorail-settsu`、`jp-27322-1956-nose-town-founded` |
| `jp-sakai-website` | 大阪府堺市 | 堺市「リンク・著作権等について」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-27100-1945-osaka-air-raid`、`jp-27140-1889-sakai-city-founded`、`jp-27140-2006-designated-city` |
| `jp-expo70-park-website` | 大阪府・万博記念公園マネジメント・パートナーズ | 万博記念公園「サイトポリシー」（無断使用・無断転載は不可） | 確認済み | 不可 | `jp-27-1970-osaka-expo` |
| `jp-jma-earthquake-reports` | 気象庁 | 公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて） | 確認済み | 可 | `jp-27-2018-osaka-north-earthquake` |
| `jp-sanda-website` | 兵庫県三田市 | 三田市「著作権について」（出所を明示すれば引用・転載・複製できる） | 確認済み | 不可 | `jp-28219-1958-sanda-city-founded`、`jp-28219-1987-fastest-growing-city`、`jp-28219-1987-technopark` |
| `jp-inagawa-website` | 兵庫県猪名川町 | 猪名川町「このサイトについて」（無断での複製・転用は不可） | 確認済み | 不可 | `jp-28301-1955-inagawa-town-founded`、`jp-28301-1975-nissei-new-town`、`jp-28301-1978-nose-railway-nissei-line` |
| `jp-erca-air-pollution-lawsuits` | 独立行政法人 環境再生保全機構 | 環境再生保全機構ホームページの掲載情報（ページに「All rights Reserved」の表示。二次利用の条件は未確認） | 要確認 | 不明（置かない） | `jp-28202-2000-air-pollution-settlement` |
| `jp-yokohama-statistics-portal` | 神奈川県横浜市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-14100.aging_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.population`、`jp-14100.working_age_share` |
| `jp-nagoya-statistics` | 愛知県名古屋市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-23100.aging_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-23100.population`、`jp-23100.residential_land_price_before_1983`、`jp-23100.working_age_share` |
| `jp-kanagawa-population-statistics` | 神奈川県 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-14130.households`、`jp-14130.population`、`jp-14150.households`、`jp-14150.population` |
| `jp-kanagawa-land-price-survey` | 神奈川県 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-14100.residential_land_price_before_1983`、`jp-14130.residential_land_price_before_1983`、`jp-14150.residential_land_price_before_1983` |
| `jp-kyoto-pref-statistical-yearbook` | 京都府 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-26204.population`、`jp-26206.population`、`jp-26207.population`、`jp-26208.population`、`jp-26209.population`、`jp-26210.population`、`jp-26211.population` |
| `jp-nagaokakyo-statistics` | 京都府長岡京市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-26209.households` |
| `jp-okinawa-population-estimates` | 沖縄県 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-47201.population`、`jp-47211.population` |
| `jp-okinawa-city-statistics` | 沖縄県沖縄市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-47211.households`、`jp-47211.population` |
| `jp-kumamoto-city-statistics` | 熊本県熊本市 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-43100.households`、`jp-43100.population` |
| `jp-wakayama-city-census` | 和歌山県和歌山市 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-30201.aging_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.working_age_share` |
| `jp-shinjuku-census-ages` | 東京都新宿区 | クリエイティブ・コモンズ 表示 3.0（CC BY 3.0） | 確認済み | 可 | `jp-13104.aging_rate`、`jp-13104.child_population_share`、`jp-13104.working_age_share` |
| `jp-shizuoka-city-statistics` | 静岡県静岡市 | クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0） | 確認済み | 可 | `jp-22100.households`、`jp-22100.population` |
| `jp-shugiin-laws` | 衆議院 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-1962-new-industrial-cities-law`、`jp-1978-depressed-industries-law`、`jp-2002-factory-limits-abolished` |
| `jp-moe-ground-subsidence` | 環境省 | 公共データ利用規約（第1.0版）（PDL1.0） | 確認済み | 可 | `jp-28202-1957-industrial-water-law`、`jp-28207-1963-industrial-water-law` |
| `jp-fukuoka-pref-website` | 福岡県 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-40-1992-toyota-kyushu` |
| `jp-shizuoka-pref-website` | 静岡県 | 静岡県「著作権・リンクについて」 | 確認済み | 不可 | `jp-22100-1939-nippon-light-metal` |
| `jp-asahikawa-city-centre-plan` | 北海道旭川市 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-01204-2009-marui-imai-closed` |
| `jp-hokudai-repository` | 北海道大学 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-01202-1978-depressed-region` |
| `jp-revic-website` | 株式会社地域経済活性化支援機構 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-47201-2014-okinawa-mitsukoshi-closure` |
| `jp-mhi-website` | 三菱重工業株式会社 | 三菱重工「サイトのご利用条件」 | 確認済み | 不可 | `jp-14100-1983-yokohama-shipyard-moved`、`jp-34100-1944-mitsubishi-hiroshima` |
| `jp-kobelco-website` | 株式会社神戸製鋼所 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-28100-1959-nadahama-blast-furnace`、`jp-28100-2017-kobe-works-consolidation` |
| `jp-sharp-website` | シャープ株式会社 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-27140-2009-sharp-lcd-plant` |
| `jp-honda-newsroom` | 本田技研工業株式会社 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-22130-2008-honda-motorcycles-moved`、`jp-43403-2008-honda-large-motorcycles` |
| `jp-nissan-newsroom` | 日産自動車株式会社 | 日産自動車ニュースルーム「利用規約」 | 確認済み | 不可 | `jp-1999-nissan-revival-plan` |
| `jp-toyota-kyushu` | トヨタ自動車九州株式会社 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-40-1992-toyota-kyushu` |
| `jp-nidec-website` | ニデック株式会社 | ニデック「このサイトについて」 | 確認済み | 不可 | `jp-26208-2019-nidec-park-plan` |
| `jp-mitsubishi-electric-website` | 三菱電機株式会社 | 三菱電機「ウェブサイト利用規約」 | 確認済み | 不可 | `jp-43-1967-first-chip-plant-in-kyushu` |
| `jp-wakayama-pref-assembly` | 和歌山県議会 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-30201-1961-wakayama-steelworks`、`jp-30201-2021-one-blast-furnace` |
| `jp-komazawa-steelworks` | 駒澤大学（小林正人） | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-27140-1965-sakai-steelworks` |
| `jp-jstage-tetsu-to-hagane` | 一般社団法人日本鉄鋼協会 | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-27140-1990-sakai-blast-furnace-stopped` |
| `jp-jstage-steel-restructuring` | J-STAGE（学会誌の論文） | 要確認（規約のページを見つけられていない） | 要確認 | 不明（置かない） | `jp-30201-2021-one-blast-furnace` |

## 情報源の詳細

### `jp-stat-labour-force-survey`

- 機関名：総務省統計局
- 資料名：労働力調査 長期時系列データ（表2 就業状態別15歳以上人口）
- URL：https://www.stat.go.jp/data/roudou/longtime/03roudou.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「労働力調査 長期時系列データ」（総務省統計局）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_estat.py`）、APIキー：不要
- 使うデータ：`jp.unemployment_rate`
- 利用条件メモ：ファイルは e-Stat から取得する。統計局のサイトの利用規約は公共データ利用規約（第1.0版）で、数値データや簡単な表は著作権の対象ではないと明記されている（https://www.stat.go.jp/info/riyou.html）。

### `jp-mhlw-monthly-labour-survey`

- 機関名：厚生労働省
- 資料名：毎月勤労統計調査 長期時系列表（賃金指数 現金給与総額、事業所規模30人以上）
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00450071
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「毎月勤労統計調査」（厚生労働省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_estat.py`）、APIキー：不要
- 使うデータ：`jp.nominal_wage_index`
- 利用条件メモ：厚生労働省のサイトの利用規約は公共データ利用規約（第1.0版）（https://www.mhlw.go.jp/chosakuken/index.html）。

### `jp-boj-time-series-api`

- 機関名：日本銀行
- 資料名：時系列統計データ検索サイト API（基準割引率および基準貸付利率 IR01）
- URL：https://www.stat-search.boj.or.jp/
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：日本銀行 時系列統計データ検索サイト API 利用規約、サイトのご利用上の留意点（https://www.stat-search.boj.or.jp/info/api_notice.pdf）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：API（`scripts/toki_data/fetch_jp_boj.py`）、APIキー：不要
- 使うデータ：`jp.basic_discount_rate`
- 利用条件メモ：API 利用規約：上のクレジット表示が必要。サービスを公開するときは日本銀行に連絡する。高い頻度で呼び出さない。サイトのご利用上の留意点（https://www.stat-search.boj.or.jp/info/notice.html）：出所を明記すれば転載・複製できるが、商用目的の場合は事前に日本銀行に相談が必要。日本銀行に無断で改変はできない。生データは置かない（not_allowed は商用利用の可能性を考えた慎重な扱い）。当面は非商用として扱う（2026-12-04 決定）。公開の前に商用かどうかを判断し直し、商用なら日本銀行に事前に相談する。

### `jp-boj-prime-rate`

- 機関名：日本銀行
- 資料名：プライムレート（主要行）の推移（2001年以降、1989年～2000年、1966年～1988年）
- URL：https://www.boj.or.jp/statistics/dl/loan/prime/prime.htm
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：日本銀行ホームページ「著作権・免責事項」（https://www.boj.or.jp/about/copyright.htm）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_loan_rates.py`）、APIキー：不要
- 使うデータ：`jp.short_term_prime_rate`
- 利用条件メモ：「著作権・免責事項」（2026-12-09 確認）：出所を明記すれば転載・複製できるが、商用目的の転載・複製は事前に日本銀行（情報サービス局）に相談する。日本銀行に無断で改変はできない。ゲームでは年ごとの金利の数値だけを計算と表示に使い、表そのものは載せない。生データ（HTML）はリポジトリに置かない。

### `jp-jhf-kouko-base-rate`

- 機関名：住宅金融支援機構
- 資料名：（参考）旧公庫融資基準金利の推移（昭和50年～平成10年、平成11年～平成20年、平成21年～平成26年、平成27年～令和2年2月）
- URL：https://jhffaq.jp/jhffaq/jhf/web/listByCategory_kijunkinri.html
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：住宅金融支援機構「サイトのご利用にあたって」（2. 著作権について）（https://www.jhf.go.jp/terms/index.html）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_loan_rates.py`）、APIキー：不要
- 使うデータ：`jp.housing_finance_agency_base_rate`
- 利用条件メモ：「サイトのご利用にあたって」（2026-12-09 確認）：私的使用・引用など著作権法で認められた場合を除き、無断で転載・改変はできない。引用するときは出所を明示する。ゲームでは年ごとの金利の数値（事実）だけを計算と表示に使い、表そのものは載せない。生データ（PDF）はリポジトリに置かない。

### `jp-mof-jgb-interest-rates`

- 機関名：財務省
- 資料名：国債金利情報（ヒストリカルデータ jgbcm_all.csv）
- URL：https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mof.go.jp/about_mof/notice/index.html）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国債金利情報」（財務省）（https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_mof_jgb.py`）、APIキー：不要
- 使うデータ：`jp.jgb_10y_yield`

### `jp-mof-trade-statistics`

- 機関名：財務省
- 資料名：財務省貿易統計 輸出入額の推移（地域（国）別・年別）
- URL：https://www.customs.go.jp/toukei/suii/html/time.htm
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.customs.go.jp/kyotsu/rules.htm）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「財務省貿易統計」（財務省）（https://www.customs.go.jp/toukei/suii/html/time.htm）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_customs_trade.py`）、APIキー：不要
- 使うデータ：`jp.export_share_cn`、`jp.export_share_de`、`jp.export_share_kr`、`jp.export_share_us`
- 利用条件メモ：税関ホームページの利用規約（2026-12-30 確認）で、著作権は特記のない限り財務省に帰属し、権利表記のない限り PDL1.0 が適用されるとされている。
- 備考：年別の CSV は1979年から。

### `jp-mlit-land-price-public-notice`

- 機関名：国土交通省
- 資料名：地価公示 全国の平均価格・変動率推移（001989457.xls）
- URL：https://www.mlit.go.jp/totikensangyo/totikensangyo_fr4_000043.html
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mlit.go.jp/link.html）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「地価公示」（国土交通省）（https://www.mlit.go.jp/totikensangyo/totikensangyo_fr4_000043.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_mlit.py`）、APIキー：不要
- 使うデータ：`jp.residential_land_price`
- 利用条件メモ：加工した情報を、国が作成したかのような態様で公表・利用してはいけない（国土交通省の利用規約の重要事項）。

### `jp-mlit-housing-starts`

- 機関名：国土交通省
- 資料名：建築着工統計調査 時系列一覧（利用関係別－新設住宅の戸数・床面積 001979030.xls、構造別・用途別 都道府県別 001998976.xls）
- URL：https://www.mlit.go.jp/sogoseisaku/jouhouka/sosei_jouhouka_tk4_000002.html
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mlit.go.jp/link.html）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「建築着工統計調査」（国土交通省）（https://www.mlit.go.jp/sogoseisaku/jouhouka/sosei_jouhouka_tk4_000002.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_mlit.py`）、APIキー：不要
- 使うデータ：`jp.housing_starts`、`jp.residential_building_cost_non_wood`、`jp.residential_building_cost_wood`
- 利用条件メモ：加工した情報を、国が作成したかのような態様で公表・利用してはいけない（国土交通省の利用規約の重要事項）。 都道府県別の建築単価（001998976.xls）は scripts/toki_data/fetch_jp_building_cost.py で取る（P5）。

### `jp-mlit-website`

- 機関名：国土交通省
- 資料名：国土交通省ウェブサイトの資料（住宅ローン減税の制度概要・経緯等の審議会資料）
- URL：https://www.mlit.go.jp/policy/shingikai/content/001764617.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mlit.go.jp/link.html）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：国土交通省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp-12-1978-narita-airport`、`jp-12-1997-aqualine`、`jp-1962-new-industrial-cities-law`、`jp-1964-kinki-factory-limits-law`、`jp-2000-large-store-law-abolished`、`jp-2002-factory-limits-abolished`、`jp-23-2005-chubu-airport`、`jp-27100-1933-midosuji-line`、`jp-27100-1964-midosuji-line-shin-osaka`、`jp-27205-1970-midosuji-line-esaka`、`jp-28-1998-akashi-kaikyo-bridge`、`jp-33-1988-seto-ohashi`、`jp-43100-1953-flood`、`jp.housing_loan_deduction`
- 利用条件メモ：加工した情報を、国が作成したかのような態様で公表・利用してはいけない（国土交通省の利用規約の重要事項）。

### `worldbank-wdi`

- 機関名：World Bank（世界銀行）
- 資料名：World Development Indicators（API v2）
- URL：https://datacatalog.worldbank.org/search/dataset/0037712/World-Development-Indicators
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（World Bank Terms of Use for Datasets の追加条件つき）（https://www.worldbank.org/ext/en/legal/terms-conditions/datasets）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：API（`scripts/toki_data/fetch_worldbank.py`）、APIキー：不要
- 使うデータ：`cn.aging_rate`、`cn.cpi`、`cn.internet_users`、`cn.mobile_subscriptions`、`cn.population`、`cn.real_gdp`、`cn.total_fertility_rate`、`cn.unemployment_rate`、`cn.working_age_share`、`comparisons/lead_lag.json`、`de.aging_rate`、`de.cpi`、`de.internet_users`、`de.mobile_subscriptions`、`de.population`、`de.real_gdp`、`de.total_fertility_rate`、`de.unemployment_rate`、`de.working_age_share`、`jp.aging_rate`、`jp.cpi`、`jp.export_share_cn`、`jp.export_share_de`、`jp.export_share_kr`、`jp.export_share_us`、`jp.internet_users`、`jp.mobile_subscriptions`、`jp.population`、`jp.total_fertility_rate`、`jp.usd_jpy`、`jp.working_age_share`、`kr.aging_rate`、`kr.cpi`、`kr.internet_users`、`kr.mobile_subscriptions`、`kr.population`、`kr.real_gdp`、`kr.total_fertility_rate`、`kr.unemployment_rate`、`kr.working_age_share`、`us-jp.aging_rate`、`us-jp.internet_users`、`us-jp.mobile_subscriptions`、`us-jp.total_fertility_rate`、`us-jp.working_age_share`、`us.aging_rate`、`us.internet_users`、`us.mobile_subscriptions`、`us.population`、`us.real_gdp`、`us.total_fertility_rate`、`us.working_age_share`
- 利用条件メモ：WDI のデータカタログに「This dataset is licensed under Creative Commons Attribution 4.0」と表示されている。Terms of Use for Datasets（最終更新 2018-03-23）の追加条件：出典は「The World Bank: データセット名: 元データ（分かれば）」の形で示す。データを他者に共有するときは、同じ出典表示の義務を引き継がせる。世界銀行が利用に参加・後援・承認していると示唆しない。世界銀行の名称・ロゴを結びつけて使わない。

### `us-frb-h15`

- 機関名：Board of Governors of the Federal Reserve System（連邦準備制度理事会）
- 資料名：H.15 Selected Interest Rates（FRB_h15_xml.zip）
- URL：https://www.federalreserve.gov/releases/h15/
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：パブリックドメイン（FRB のウェブサイトの免責事項・著作権の案内）（https://www.federalreserve.gov/disclaimer.htm）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_us_frb_h15.py`）、APIキー：不要
- 使うデータ：`us.federal_funds_rate`、`us.treasury_10y_yield`
- 利用条件メモ：FRB のサイトの情報はパブリックドメインで、出所として FRB を示すよう求めている。Data Download Program の preformatted data package は 2027年3月31日に終了予定と案内されているため、H.15 のページにある XML 一式を使う。

### `us-bls`

- 機関名：U.S. Bureau of Labor Statistics（米国労働統計局）
- 資料名：Public Data API（Current Population Survey LNU04000000、CPI-U CUUR0000SA0）
- URL：https://www.bls.gov/cps/
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（BLS の API 利用規約と著作権の案内）（https://www.bls.gov/developers/termsOfService.htm）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：API（`scripts/toki_data/fetch_us_bls.py`）、APIキー：不要
- 使うデータ：`us.cpi`、`us.unemployment_rate`
- 利用条件メモ：www.bls.gov はブラウザ以外からのアクセスを拒否する（2026-12-04、HTTP 403）ため、規約の本文を読めていない。ブラウザで https://www.bls.gov/opub/copyright-information.htm を確認する。API（api.bls.gov）は使える。API v1 はキー不要。v2 のキーはリクエスト本文で送る仕様なので、使う場合は各自の端末の環境変数 BLS_API_KEY に置き、リポジトリには置かない。

### `us-fhfa-hpi`

- 機関名：U.S. Federal Housing Finance Agency（米国連邦住宅金融庁）
- 資料名：FHFA House Price Index®（All-Transactions Indexes, U.S. and Census Divisions, quarterly）
- URL：https://www.fhfa.gov/data/hpi
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（FHFA のデータ利用条件）（https://www.fhfa.gov/about/fhfa-policies）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_us_fhfa.py`）、APIキー：不要
- 使うデータ：`us.house_price_index`
- 利用条件メモ：使っているのは CSV のダウンロードで、HPI のファイルそのものの利用条件は見つけられていない。慎重な扱いとして、FHFA の API 利用規約（https://www.fhfa.gov/about/fhfa-policies/api-terms-of-service、2026-12-04 に本文を確認）の表示文をクレジットに使う。同規約：出所を示すために「Source: FHFA®」のように FHFA の名称を使えるが、製品などを推奨していると示す使い方は禁止。API で得た内容を改変したり偽って示したりしてはいけない。FHFA House Price Index は FHFA の登録商標。

### `jp-mext-school-basic-survey`

- 機関名：文部科学省
- 資料名：学校基本調査 年次統計（総括表4 進学率（昭和23年～））
- URL：https://www.e-stat.go.jp/stat-search/files?layout=dataset&toukei=00400001&tstat=000001011528&stat_infid=000031852304
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「学校基本調査 年次統計」（文部科学省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_estat_society.py`）、APIキー：不要
- 使うデータ：`jp.high_school_enrollment_rate`、`jp.university_enrollment_rate`、`us-jp.university_enrollment`
- 利用条件メモ：ファイルは e-Stat から取得する。e-Stat の利用規約は労働力調査などと同じ（2026-12-04 確認）。

### `jp-stat-census`

- 機関名：総務省統計局
- 資料名：国勢調査（平成17年国勢調査 最終報告書「日本の人口」第55表、国勢調査 時系列データ 世帯の家族類型3、国勢調査 時系列データ 第6表 年齢（3区分）市区町村、昭和30・40・50年国勢調査 市区町村別人口、平成7・12年国勢調査 市区町村別世帯数、平成22年〜令和7年国勢調査 市区町村別の主な結果、平成12年〜令和7年国勢調査 住宅の建て方別の世帯数、昭和35〜50年国勢調査 大きな市の年齢別人口・世帯数、1960年国勢調査報告（琉球政府））
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200521
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国勢調査」（総務省統計局）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_estat_society.py`）、APIキー：不要
- 使うデータ：`jp-01100.aging_rate`、`jp-01100.child_population_share`、`jp-01100.households`、`jp-01100.influence_limits`、`jp-01100.main_households_apartment_11f_plus`、`jp-01100.main_households_apartment_1_2f`、`jp-01100.main_households_apartment_3_5f`、`jp-01100.main_households_apartment_6_10f`、`jp-01100.main_households_detached`、`jp-01100.main_households_row`、`jp-01100.population`、`jp-01100.working_age_share`、`jp-01202.aging_rate`、`jp-01202.child_population_share`、`jp-01202.households`、`jp-01202.influence_limits`、`jp-01202.main_households_apartment_11f_plus`、`jp-01202.main_households_apartment_1_2f`、`jp-01202.main_households_apartment_3_5f`、`jp-01202.main_households_apartment_6_10f`、`jp-01202.main_households_detached`、`jp-01202.main_households_row`、`jp-01202.population`、`jp-01202.working_age_share`、`jp-01204.aging_rate`、`jp-01204.child_population_share`、`jp-01204.households`、`jp-01204.influence_limits`、`jp-01204.main_households_apartment_11f_plus`、`jp-01204.main_households_apartment_1_2f`、`jp-01204.main_households_apartment_3_5f`、`jp-01204.main_households_apartment_6_10f`、`jp-01204.main_households_detached`、`jp-01204.main_households_row`、`jp-01204.population`、`jp-01204.working_age_share`、`jp-04100.aging_rate`、`jp-04100.child_population_share`、`jp-04100.households`、`jp-04100.influence_limits`、`jp-04100.main_households_apartment_11f_plus`、`jp-04100.main_households_apartment_1_2f`、`jp-04100.main_households_apartment_3_5f`、`jp-04100.main_households_apartment_6_10f`、`jp-04100.main_households_detached`、`jp-04100.main_households_row`、`jp-04100.population`、`jp-04100.working_age_share`、`jp-08201.aging_rate`、`jp-08201.child_population_share`、`jp-08201.households`、`jp-08201.influence_limits`、`jp-08201.main_households_apartment_11f_plus`、`jp-08201.main_households_apartment_1_2f`、`jp-08201.main_households_apartment_3_5f`、`jp-08201.main_households_apartment_6_10f`、`jp-08201.main_households_detached`、`jp-08201.main_households_row`、`jp-08201.population`、`jp-08201.working_age_share`、`jp-09201.aging_rate`、`jp-09201.child_population_share`、`jp-09201.households`、`jp-09201.influence_limits`、`jp-09201.main_households_apartment_11f_plus`、`jp-09201.main_households_apartment_1_2f`、`jp-09201.main_households_apartment_3_5f`、`jp-09201.main_households_apartment_6_10f`、`jp-09201.main_households_detached`、`jp-09201.main_households_row`、`jp-09201.population`、`jp-09201.working_age_share`、`jp-10201.aging_rate`、`jp-10201.child_population_share`、`jp-10201.households`、`jp-10201.influence_limits`、`jp-10201.main_households_apartment_11f_plus`、`jp-10201.main_households_apartment_1_2f`、`jp-10201.main_households_apartment_3_5f`、`jp-10201.main_households_apartment_6_10f`、`jp-10201.main_households_detached`、`jp-10201.main_households_row`、`jp-10201.population`、`jp-10201.working_age_share`、`jp-11100.aging_rate`、`jp-11100.child_population_share`、`jp-11100.households`、`jp-11100.influence_limits`、`jp-11100.main_households_apartment_11f_plus`、`jp-11100.main_households_apartment_1_2f`、`jp-11100.main_households_apartment_3_5f`、`jp-11100.main_households_apartment_6_10f`、`jp-11100.main_households_detached`、`jp-11100.main_households_row`、`jp-11100.population`、`jp-11100.working_age_share`、`jp-12100.aging_rate`、`jp-12100.child_population_share`、`jp-12100.households`、`jp-12100.influence_limits`、`jp-12100.main_households_apartment_11f_plus`、`jp-12100.main_households_apartment_1_2f`、`jp-12100.main_households_apartment_3_5f`、`jp-12100.main_households_apartment_6_10f`、`jp-12100.main_households_detached`、`jp-12100.main_households_row`、`jp-12100.population`、`jp-12100.working_age_share`、`jp-13104.aging_rate`、`jp-13104.child_population_share`、`jp-13104.households`、`jp-13104.influence_limits`、`jp-13104.main_households_apartment_11f_plus`、`jp-13104.main_households_apartment_1_2f`、`jp-13104.main_households_apartment_3_5f`、`jp-13104.main_households_apartment_6_10f`、`jp-13104.main_households_detached`、`jp-13104.main_households_row`、`jp-13104.population`、`jp-13104.working_age_share`、`jp-13108.aging_rate`、`jp-13108.child_population_share`、`jp-13108.households`、`jp-13108.influence_limits`、`jp-13108.main_households_apartment_11f_plus`、`jp-13108.main_households_apartment_1_2f`、`jp-13108.main_households_apartment_3_5f`、`jp-13108.main_households_apartment_6_10f`、`jp-13108.main_households_detached`、`jp-13108.main_households_row`、`jp-13108.population`、`jp-13108.working_age_share`、`jp-13112.aging_rate`、`jp-13112.child_population_share`、`jp-13112.households`、`jp-13112.influence_limits`、`jp-13112.main_households_apartment_11f_plus`、`jp-13112.main_households_apartment_1_2f`、`jp-13112.main_households_apartment_3_5f`、`jp-13112.main_households_apartment_6_10f`、`jp-13112.main_households_detached`、`jp-13112.main_households_row`、`jp-13112.population`、`jp-13112.working_age_share`、`jp-14100.aging_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.influence_limits`、`jp-14100.main_households_apartment_11f_plus`、`jp-14100.main_households_apartment_1_2f`、`jp-14100.main_households_apartment_3_5f`、`jp-14100.main_households_apartment_6_10f`、`jp-14100.main_households_detached`、`jp-14100.main_households_row`、`jp-14100.population`、`jp-14100.working_age_share`、`jp-14130.aging_rate`、`jp-14130.child_population_share`、`jp-14130.households`、`jp-14130.influence_limits`、`jp-14130.main_households_apartment_11f_plus`、`jp-14130.main_households_apartment_1_2f`、`jp-14130.main_households_apartment_3_5f`、`jp-14130.main_households_apartment_6_10f`、`jp-14130.main_households_detached`、`jp-14130.main_households_row`、`jp-14130.population`、`jp-14130.working_age_share`、`jp-14150.aging_rate`、`jp-14150.child_population_share`、`jp-14150.households`、`jp-14150.influence_limits`、`jp-14150.main_households_apartment_11f_plus`、`jp-14150.main_households_apartment_1_2f`、`jp-14150.main_households_apartment_3_5f`、`jp-14150.main_households_apartment_6_10f`、`jp-14150.main_households_detached`、`jp-14150.main_households_row`、`jp-14150.population`、`jp-14150.working_age_share`、`jp-15100.aging_rate`、`jp-15100.child_population_share`、`jp-15100.households`、`jp-15100.influence_limits`、`jp-15100.main_households_apartment_11f_plus`、`jp-15100.main_households_apartment_1_2f`、`jp-15100.main_households_apartment_3_5f`、`jp-15100.main_households_apartment_6_10f`、`jp-15100.main_households_detached`、`jp-15100.main_households_row`、`jp-15100.population`、`jp-15100.working_age_share`、`jp-22100.aging_rate`、`jp-22100.child_population_share`、`jp-22100.households`、`jp-22100.influence_limits`、`jp-22100.main_households_apartment_11f_plus`、`jp-22100.main_households_apartment_1_2f`、`jp-22100.main_households_apartment_3_5f`、`jp-22100.main_households_apartment_6_10f`、`jp-22100.main_households_detached`、`jp-22100.main_households_row`、`jp-22100.population`、`jp-22100.working_age_share`、`jp-22130.aging_rate`、`jp-22130.child_population_share`、`jp-22130.households`、`jp-22130.influence_limits`、`jp-22130.main_households_apartment_11f_plus`、`jp-22130.main_households_apartment_1_2f`、`jp-22130.main_households_apartment_3_5f`、`jp-22130.main_households_apartment_6_10f`、`jp-22130.main_households_detached`、`jp-22130.main_households_row`、`jp-22130.population`、`jp-22130.working_age_share`、`jp-23100.aging_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.influence_limits`、`jp-23100.main_households_apartment_11f_plus`、`jp-23100.main_households_apartment_1_2f`、`jp-23100.main_households_apartment_3_5f`、`jp-23100.main_households_apartment_6_10f`、`jp-23100.main_households_detached`、`jp-23100.main_households_row`、`jp-23100.population`、`jp-23100.working_age_share`、`jp-25201.aging_rate`、`jp-25201.child_population_share`、`jp-25201.households`、`jp-25201.influence_limits`、`jp-25201.main_households_apartment_11f_plus`、`jp-25201.main_households_apartment_1_2f`、`jp-25201.main_households_apartment_3_5f`、`jp-25201.main_households_apartment_6_10f`、`jp-25201.main_households_detached`、`jp-25201.main_households_row`、`jp-25201.population`、`jp-25201.working_age_share`、`jp-26100.aging_rate`、`jp-26100.child_population_share`、`jp-26100.influence_limits`、`jp-26100.main_households_apartment_11f_plus`、`jp-26100.main_households_apartment_1_2f`、`jp-26100.main_households_apartment_3_5f`、`jp-26100.main_households_apartment_6_10f`、`jp-26100.main_households_detached`、`jp-26100.main_households_row`、`jp-26100.working_age_share`、`jp-26204.aging_rate`、`jp-26204.child_population_share`、`jp-26204.households`、`jp-26204.influence_limits`、`jp-26204.main_households_apartment_11f_plus`、`jp-26204.main_households_apartment_1_2f`、`jp-26204.main_households_apartment_3_5f`、`jp-26204.main_households_apartment_6_10f`、`jp-26204.main_households_detached`、`jp-26204.main_households_row`、`jp-26204.population`、`jp-26204.working_age_share`、`jp-26206.aging_rate`、`jp-26206.child_population_share`、`jp-26206.households`、`jp-26206.influence_limits`、`jp-26206.main_households_apartment_11f_plus`、`jp-26206.main_households_apartment_1_2f`、`jp-26206.main_households_apartment_3_5f`、`jp-26206.main_households_apartment_6_10f`、`jp-26206.main_households_detached`、`jp-26206.main_households_row`、`jp-26206.population`、`jp-26206.working_age_share`、`jp-26207.aging_rate`、`jp-26207.child_population_share`、`jp-26207.households`、`jp-26207.influence_limits`、`jp-26207.main_households_apartment_11f_plus`、`jp-26207.main_households_apartment_1_2f`、`jp-26207.main_households_apartment_3_5f`、`jp-26207.main_households_apartment_6_10f`、`jp-26207.main_households_detached`、`jp-26207.main_households_row`、`jp-26207.population`、`jp-26207.working_age_share`、`jp-26208.aging_rate`、`jp-26208.child_population_share`、`jp-26208.households`、`jp-26208.influence_limits`、`jp-26208.main_households_apartment_11f_plus`、`jp-26208.main_households_apartment_1_2f`、`jp-26208.main_households_apartment_3_5f`、`jp-26208.main_households_apartment_6_10f`、`jp-26208.main_households_detached`、`jp-26208.main_households_row`、`jp-26208.population`、`jp-26208.working_age_share`、`jp-26209.aging_rate`、`jp-26209.child_population_share`、`jp-26209.households`、`jp-26209.influence_limits`、`jp-26209.main_households_apartment_11f_plus`、`jp-26209.main_households_apartment_1_2f`、`jp-26209.main_households_apartment_3_5f`、`jp-26209.main_households_apartment_6_10f`、`jp-26209.main_households_detached`、`jp-26209.main_households_row`、`jp-26209.population`、`jp-26209.working_age_share`、`jp-26210.aging_rate`、`jp-26210.child_population_share`、`jp-26210.households`、`jp-26210.influence_limits`、`jp-26210.main_households_apartment_11f_plus`、`jp-26210.main_households_apartment_1_2f`、`jp-26210.main_households_apartment_3_5f`、`jp-26210.main_households_apartment_6_10f`、`jp-26210.main_households_detached`、`jp-26210.main_households_row`、`jp-26210.population`、`jp-26210.working_age_share`、`jp-26211.aging_rate`、`jp-26211.child_population_share`、`jp-26211.households`、`jp-26211.influence_limits`、`jp-26211.main_households_apartment_11f_plus`、`jp-26211.main_households_apartment_1_2f`、`jp-26211.main_households_apartment_3_5f`、`jp-26211.main_households_apartment_6_10f`、`jp-26211.main_households_detached`、`jp-26211.main_households_row`、`jp-26211.population`、`jp-26211.working_age_share`、`jp-27100.aging_rate`、`jp-27100.child_population_share`、`jp-27100.influence_limits`、`jp-27100.main_households_apartment_11f_plus`、`jp-27100.main_households_apartment_1_2f`、`jp-27100.main_households_apartment_3_5f`、`jp-27100.main_households_apartment_6_10f`、`jp-27100.main_households_detached`、`jp-27100.main_households_row`、`jp-27100.working_age_share`、`jp-27140.aging_rate`、`jp-27140.child_population_share`、`jp-27140.households`、`jp-27140.influence_limits`、`jp-27140.main_households_apartment_11f_plus`、`jp-27140.main_households_apartment_1_2f`、`jp-27140.main_households_apartment_3_5f`、`jp-27140.main_households_apartment_6_10f`、`jp-27140.main_households_detached`、`jp-27140.main_households_row`、`jp-27140.population`、`jp-27140.working_age_share`、`jp-27203.aging_rate`、`jp-27203.child_population_share`、`jp-27203.households`、`jp-27203.influence_limits`、`jp-27203.main_households_apartment_11f_plus`、`jp-27203.main_households_apartment_1_2f`、`jp-27203.main_households_apartment_3_5f`、`jp-27203.main_households_apartment_6_10f`、`jp-27203.main_households_detached`、`jp-27203.main_households_row`、`jp-27203.population`、`jp-27203.working_age_share`、`jp-27204.aging_rate`、`jp-27204.child_population_share`、`jp-27204.households`、`jp-27204.influence_limits`、`jp-27204.main_households_apartment_11f_plus`、`jp-27204.main_households_apartment_1_2f`、`jp-27204.main_households_apartment_3_5f`、`jp-27204.main_households_apartment_6_10f`、`jp-27204.main_households_detached`、`jp-27204.main_households_row`、`jp-27204.population`、`jp-27204.working_age_share`、`jp-27205.aging_rate`、`jp-27205.child_population_share`、`jp-27205.households`、`jp-27205.influence_limits`、`jp-27205.main_households_apartment_11f_plus`、`jp-27205.main_households_apartment_1_2f`、`jp-27205.main_households_apartment_3_5f`、`jp-27205.main_households_apartment_6_10f`、`jp-27205.main_households_detached`、`jp-27205.main_households_row`、`jp-27205.population`、`jp-27205.working_age_share`、`jp-27207.aging_rate`、`jp-27207.child_population_share`、`jp-27207.households`、`jp-27207.influence_limits`、`jp-27207.main_households_apartment_11f_plus`、`jp-27207.main_households_apartment_1_2f`、`jp-27207.main_households_apartment_3_5f`、`jp-27207.main_households_apartment_6_10f`、`jp-27207.main_households_detached`、`jp-27207.main_households_row`、`jp-27207.population`、`jp-27207.working_age_share`、`jp-27211.aging_rate`、`jp-27211.child_population_share`、`jp-27211.households`、`jp-27211.influence_limits`、`jp-27211.main_households_apartment_11f_plus`、`jp-27211.main_households_apartment_1_2f`、`jp-27211.main_households_apartment_3_5f`、`jp-27211.main_households_apartment_6_10f`、`jp-27211.main_households_detached`、`jp-27211.main_households_row`、`jp-27211.population`、`jp-27211.working_age_share`、`jp-27220.aging_rate`、`jp-27220.child_population_share`、`jp-27220.households`、`jp-27220.influence_limits`、`jp-27220.main_households_apartment_11f_plus`、`jp-27220.main_households_apartment_1_2f`、`jp-27220.main_households_apartment_3_5f`、`jp-27220.main_households_apartment_6_10f`、`jp-27220.main_households_detached`、`jp-27220.main_households_row`、`jp-27220.population`、`jp-27220.working_age_share`、`jp-27224.aging_rate`、`jp-27224.child_population_share`、`jp-27224.households`、`jp-27224.influence_limits`、`jp-27224.main_households_apartment_11f_plus`、`jp-27224.main_households_apartment_1_2f`、`jp-27224.main_households_apartment_3_5f`、`jp-27224.main_households_apartment_6_10f`、`jp-27224.main_households_detached`、`jp-27224.main_households_row`、`jp-27224.population`、`jp-27224.working_age_share`、`jp-27301.aging_rate`、`jp-27301.child_population_share`、`jp-27301.households`、`jp-27301.influence_limits`、`jp-27301.main_households_apartment_11f_plus`、`jp-27301.main_households_apartment_1_2f`、`jp-27301.main_households_apartment_3_5f`、`jp-27301.main_households_apartment_6_10f`、`jp-27301.main_households_detached`、`jp-27301.main_households_row`、`jp-27301.population`、`jp-27301.working_age_share`、`jp-27321.aging_rate`、`jp-27321.child_population_share`、`jp-27321.households`、`jp-27321.influence_limits`、`jp-27321.main_households_apartment_11f_plus`、`jp-27321.main_households_apartment_1_2f`、`jp-27321.main_households_apartment_3_5f`、`jp-27321.main_households_apartment_6_10f`、`jp-27321.main_households_detached`、`jp-27321.main_households_row`、`jp-27321.population`、`jp-27321.working_age_share`、`jp-27322.aging_rate`、`jp-27322.child_population_share`、`jp-27322.households`、`jp-27322.influence_limits`、`jp-27322.main_households_apartment_11f_plus`、`jp-27322.main_households_apartment_1_2f`、`jp-27322.main_households_apartment_3_5f`、`jp-27322.main_households_apartment_6_10f`、`jp-27322.main_households_detached`、`jp-27322.main_households_row`、`jp-27322.population`、`jp-27322.working_age_share`、`jp-28100.aging_rate`、`jp-28100.child_population_share`、`jp-28100.influence_limits`、`jp-28100.main_households_apartment_11f_plus`、`jp-28100.main_households_apartment_1_2f`、`jp-28100.main_households_apartment_3_5f`、`jp-28100.main_households_apartment_6_10f`、`jp-28100.main_households_detached`、`jp-28100.main_households_row`、`jp-28100.working_age_share`、`jp-28202.aging_rate`、`jp-28202.child_population_share`、`jp-28202.influence_limits`、`jp-28202.main_households_apartment_11f_plus`、`jp-28202.main_households_apartment_1_2f`、`jp-28202.main_households_apartment_3_5f`、`jp-28202.main_households_apartment_6_10f`、`jp-28202.main_households_detached`、`jp-28202.main_households_row`、`jp-28202.population`、`jp-28202.working_age_share`、`jp-28204.aging_rate`、`jp-28204.child_population_share`、`jp-28204.influence_limits`、`jp-28204.main_households_apartment_11f_plus`、`jp-28204.main_households_apartment_1_2f`、`jp-28204.main_households_apartment_3_5f`、`jp-28204.main_households_apartment_6_10f`、`jp-28204.main_households_detached`、`jp-28204.main_households_row`、`jp-28204.population`、`jp-28204.working_age_share`、`jp-28206.aging_rate`、`jp-28206.child_population_share`、`jp-28206.influence_limits`、`jp-28206.main_households_apartment_11f_plus`、`jp-28206.main_households_apartment_1_2f`、`jp-28206.main_households_apartment_3_5f`、`jp-28206.main_households_apartment_6_10f`、`jp-28206.main_households_detached`、`jp-28206.main_households_row`、`jp-28206.population`、`jp-28206.working_age_share`、`jp-28207.aging_rate`、`jp-28207.child_population_share`、`jp-28207.influence_limits`、`jp-28207.main_households_apartment_11f_plus`、`jp-28207.main_households_apartment_1_2f`、`jp-28207.main_households_apartment_3_5f`、`jp-28207.main_households_apartment_6_10f`、`jp-28207.main_households_detached`、`jp-28207.main_households_row`、`jp-28207.population`、`jp-28207.working_age_share`、`jp-28214.aging_rate`、`jp-28214.child_population_share`、`jp-28214.influence_limits`、`jp-28214.main_households_apartment_11f_plus`、`jp-28214.main_households_apartment_1_2f`、`jp-28214.main_households_apartment_3_5f`、`jp-28214.main_households_apartment_6_10f`、`jp-28214.main_households_detached`、`jp-28214.main_households_row`、`jp-28214.working_age_share`、`jp-28217.aging_rate`、`jp-28217.child_population_share`、`jp-28217.influence_limits`、`jp-28217.main_households_apartment_11f_plus`、`jp-28217.main_households_apartment_1_2f`、`jp-28217.main_households_apartment_3_5f`、`jp-28217.main_households_apartment_6_10f`、`jp-28217.main_households_detached`、`jp-28217.main_households_row`、`jp-28217.population`、`jp-28217.working_age_share`、`jp-28219.aging_rate`、`jp-28219.child_population_share`、`jp-28219.influence_limits`、`jp-28219.main_households_apartment_11f_plus`、`jp-28219.main_households_apartment_1_2f`、`jp-28219.main_households_apartment_3_5f`、`jp-28219.main_households_apartment_6_10f`、`jp-28219.main_households_detached`、`jp-28219.main_households_row`、`jp-28219.population`、`jp-28219.working_age_share`、`jp-28301.aging_rate`、`jp-28301.child_population_share`、`jp-28301.influence_limits`、`jp-28301.main_households_apartment_11f_plus`、`jp-28301.main_households_apartment_1_2f`、`jp-28301.main_households_apartment_3_5f`、`jp-28301.main_households_apartment_6_10f`、`jp-28301.main_households_detached`、`jp-28301.main_households_row`、`jp-28301.population`、`jp-28301.working_age_share`、`jp-29201.aging_rate`、`jp-29201.child_population_share`、`jp-29201.households`、`jp-29201.influence_limits`、`jp-29201.main_households_apartment_11f_plus`、`jp-29201.main_households_apartment_1_2f`、`jp-29201.main_households_apartment_3_5f`、`jp-29201.main_households_apartment_6_10f`、`jp-29201.main_households_detached`、`jp-29201.main_households_row`、`jp-29201.population`、`jp-29201.working_age_share`、`jp-30201.aging_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.influence_limits`、`jp-30201.main_households_apartment_11f_plus`、`jp-30201.main_households_apartment_1_2f`、`jp-30201.main_households_apartment_3_5f`、`jp-30201.main_households_apartment_6_10f`、`jp-30201.main_households_detached`、`jp-30201.main_households_row`、`jp-30201.population`、`jp-30201.working_age_share`、`jp-33100.aging_rate`、`jp-33100.child_population_share`、`jp-33100.households`、`jp-33100.influence_limits`、`jp-33100.main_households_apartment_11f_plus`、`jp-33100.main_households_apartment_1_2f`、`jp-33100.main_households_apartment_3_5f`、`jp-33100.main_households_apartment_6_10f`、`jp-33100.main_households_detached`、`jp-33100.main_households_row`、`jp-33100.population`、`jp-33100.working_age_share`、`jp-34100.aging_rate`、`jp-34100.child_population_share`、`jp-34100.households`、`jp-34100.influence_limits`、`jp-34100.main_households_apartment_11f_plus`、`jp-34100.main_households_apartment_1_2f`、`jp-34100.main_households_apartment_3_5f`、`jp-34100.main_households_apartment_6_10f`、`jp-34100.main_households_detached`、`jp-34100.main_households_row`、`jp-34100.population`、`jp-34100.working_age_share`、`jp-40100.aging_rate`、`jp-40100.child_population_share`、`jp-40100.households`、`jp-40100.influence_limits`、`jp-40100.main_households_apartment_11f_plus`、`jp-40100.main_households_apartment_1_2f`、`jp-40100.main_households_apartment_3_5f`、`jp-40100.main_households_apartment_6_10f`、`jp-40100.main_households_detached`、`jp-40100.main_households_row`、`jp-40100.population`、`jp-40100.working_age_share`、`jp-40130.aging_rate`、`jp-40130.child_population_share`、`jp-40130.households`、`jp-40130.influence_limits`、`jp-40130.main_households_apartment_11f_plus`、`jp-40130.main_households_apartment_1_2f`、`jp-40130.main_households_apartment_3_5f`、`jp-40130.main_households_apartment_6_10f`、`jp-40130.main_households_detached`、`jp-40130.main_households_row`、`jp-40130.population`、`jp-40130.working_age_share`、`jp-40203.aging_rate`、`jp-40203.child_population_share`、`jp-40203.households`、`jp-40203.influence_limits`、`jp-40203.main_households_apartment_11f_plus`、`jp-40203.main_households_apartment_1_2f`、`jp-40203.main_households_apartment_3_5f`、`jp-40203.main_households_apartment_6_10f`、`jp-40203.main_households_detached`、`jp-40203.main_households_row`、`jp-40203.population`、`jp-40203.working_age_share`、`jp-43100.aging_rate`、`jp-43100.child_population_share`、`jp-43100.households`、`jp-43100.influence_limits`、`jp-43100.main_households_apartment_11f_plus`、`jp-43100.main_households_apartment_1_2f`、`jp-43100.main_households_apartment_3_5f`、`jp-43100.main_households_apartment_6_10f`、`jp-43100.main_households_detached`、`jp-43100.main_households_row`、`jp-43100.population`、`jp-43100.working_age_share`、`jp-43216.aging_rate`、`jp-43216.child_population_share`、`jp-43216.households`、`jp-43216.influence_limits`、`jp-43216.main_households_apartment_11f_plus`、`jp-43216.main_households_apartment_1_2f`、`jp-43216.main_households_apartment_3_5f`、`jp-43216.main_households_apartment_6_10f`、`jp-43216.main_households_detached`、`jp-43216.main_households_row`、`jp-43216.population`、`jp-43216.working_age_share`、`jp-43403.aging_rate`、`jp-43403.child_population_share`、`jp-43403.households`、`jp-43403.influence_limits`、`jp-43403.main_households_apartment_11f_plus`、`jp-43403.main_households_apartment_1_2f`、`jp-43403.main_households_apartment_3_5f`、`jp-43403.main_households_apartment_6_10f`、`jp-43403.main_households_detached`、`jp-43403.main_households_row`、`jp-43403.population`、`jp-43403.working_age_share`、`jp-43404.aging_rate`、`jp-43404.child_population_share`、`jp-43404.households`、`jp-43404.influence_limits`、`jp-43404.main_households_apartment_11f_plus`、`jp-43404.main_households_apartment_1_2f`、`jp-43404.main_households_apartment_3_5f`、`jp-43404.main_households_apartment_6_10f`、`jp-43404.main_households_detached`、`jp-43404.main_households_row`、`jp-43404.population`、`jp-43404.working_age_share`、`jp-47201.aging_rate`、`jp-47201.child_population_share`、`jp-47201.households`、`jp-47201.influence_limits`、`jp-47201.main_households_apartment_11f_plus`、`jp-47201.main_households_apartment_1_2f`、`jp-47201.main_households_apartment_3_5f`、`jp-47201.main_households_apartment_6_10f`、`jp-47201.main_households_detached`、`jp-47201.main_households_row`、`jp-47201.population`、`jp-47201.working_age_share`、`jp-47211.aging_rate`、`jp-47211.child_population_share`、`jp-47211.households`、`jp-47211.influence_limits`、`jp-47211.main_households_apartment_11f_plus`、`jp-47211.main_households_apartment_1_2f`、`jp-47211.main_households_apartment_3_5f`、`jp-47211.main_households_apartment_6_10f`、`jp-47211.main_households_detached`、`jp-47211.main_households_row`、`jp-47211.population`、`jp-47211.working_age_share`、`jp.education_by_age_1990`、`jp.one_person_household_share`、`us-jp.one_person_household_share`
- 利用条件メモ：ファイルは e-Stat から取得する。e-Stat の利用規約は労働力調査などと同じ（2026-12-04 確認）。
- 備考：市区町村の年齢3区分（P3）は scripts/toki_data/fetch_jp_census_municipal.py で取得する。住宅の建て方別の主世帯数（街並みビュー）は scripts/toki_data/fetch_jp_municipal_housing.py で取得する。阪神間の市の1950〜1965年の人口（P12）は scripts/toki_data/fetch_jp_hanshin_cities.py（スキャンした画像の PDF を目で読んだ値）。大阪府の市町の人口・世帯数（P13）は scripts/toki_data/fetch_jp_osaka_cities.py（1995年の世帯数だけは統計局のホームページのファイル）。

### `jp-stat-dashboard`

- 機関名：総務省統計局
- 資料名：統計ダッシュボード（API。国勢調査の世帯数・年齢3区分の人口・失業率・産業別の就業者、小売業年間商品販売額、製造業従業者数）
- URL：https://dashboard.e-stat.go.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（統計ダッシュボード利用規約）（https://dashboard.e-stat.go.jp/static/terms）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：統計ダッシュボード（https://dashboard.e-stat.go.jp/）のデータを加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：API（`scripts/toki_data/fetch_jp_stat_dashboard.py`）、APIキー：不要
- 使うデータ：`jp-01100.aging_rate`、`jp-01100.census_unemployment_rate`、`jp-01100.child_population_share`、`jp-01100.households`、`jp-01100.manufacturing_workers`、`jp-01100.retail_sales_since_2012`、`jp-01100.secondary_industry_share`、`jp-01100.working_age_share`、`jp-01202.aging_rate`、`jp-01202.census_unemployment_rate`、`jp-01202.child_population_share`、`jp-01202.households`、`jp-01202.manufacturing_workers`、`jp-01202.retail_sales_since_2012`、`jp-01202.secondary_industry_share`、`jp-01202.working_age_share`、`jp-01204.aging_rate`、`jp-01204.census_unemployment_rate`、`jp-01204.child_population_share`、`jp-01204.households`、`jp-01204.manufacturing_workers`、`jp-01204.retail_sales_since_2012`、`jp-01204.secondary_industry_share`、`jp-01204.working_age_share`、`jp-04100.aging_rate`、`jp-04100.census_unemployment_rate`、`jp-04100.child_population_share`、`jp-04100.households`、`jp-04100.manufacturing_workers`、`jp-04100.retail_sales_since_2012`、`jp-04100.secondary_industry_share`、`jp-04100.working_age_share`、`jp-08201.aging_rate`、`jp-08201.census_unemployment_rate`、`jp-08201.child_population_share`、`jp-08201.households`、`jp-08201.manufacturing_workers`、`jp-08201.retail_sales_since_2012`、`jp-08201.secondary_industry_share`、`jp-08201.working_age_share`、`jp-09201.aging_rate`、`jp-09201.census_unemployment_rate`、`jp-09201.child_population_share`、`jp-09201.households`、`jp-09201.manufacturing_workers`、`jp-09201.retail_sales_since_2012`、`jp-09201.secondary_industry_share`、`jp-09201.working_age_share`、`jp-10201.aging_rate`、`jp-10201.census_unemployment_rate`、`jp-10201.child_population_share`、`jp-10201.households`、`jp-10201.manufacturing_workers`、`jp-10201.retail_sales_since_2012`、`jp-10201.secondary_industry_share`、`jp-10201.working_age_share`、`jp-11100.aging_rate`、`jp-11100.census_unemployment_rate`、`jp-11100.child_population_share`、`jp-11100.households`、`jp-11100.manufacturing_workers`、`jp-11100.retail_sales_since_2012`、`jp-11100.secondary_industry_share`、`jp-11100.working_age_share`、`jp-12100.aging_rate`、`jp-12100.census_unemployment_rate`、`jp-12100.child_population_share`、`jp-12100.households`、`jp-12100.manufacturing_workers`、`jp-12100.retail_sales_since_2012`、`jp-12100.secondary_industry_share`、`jp-12100.working_age_share`、`jp-13104.aging_rate`、`jp-13104.census_unemployment_rate`、`jp-13104.child_population_share`、`jp-13104.households`、`jp-13104.manufacturing_workers`、`jp-13104.retail_sales_since_2012`、`jp-13104.secondary_industry_share`、`jp-13104.working_age_share`、`jp-13108.aging_rate`、`jp-13108.census_unemployment_rate`、`jp-13108.child_population_share`、`jp-13108.households`、`jp-13108.manufacturing_workers`、`jp-13108.retail_sales_since_2012`、`jp-13108.secondary_industry_share`、`jp-13108.working_age_share`、`jp-13112.aging_rate`、`jp-13112.census_unemployment_rate`、`jp-13112.child_population_share`、`jp-13112.households`、`jp-13112.manufacturing_workers`、`jp-13112.retail_sales_since_2012`、`jp-13112.secondary_industry_share`、`jp-13112.working_age_share`、`jp-14100.aging_rate`、`jp-14100.census_unemployment_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.manufacturing_workers`、`jp-14100.retail_sales_since_2012`、`jp-14100.secondary_industry_share`、`jp-14100.working_age_share`、`jp-14130.aging_rate`、`jp-14130.census_unemployment_rate`、`jp-14130.child_population_share`、`jp-14130.households`、`jp-14130.manufacturing_workers`、`jp-14130.retail_sales_since_2012`、`jp-14130.secondary_industry_share`、`jp-14130.working_age_share`、`jp-14150.aging_rate`、`jp-14150.census_unemployment_rate`、`jp-14150.child_population_share`、`jp-14150.households`、`jp-14150.manufacturing_workers`、`jp-14150.retail_sales_since_2012`、`jp-14150.secondary_industry_share`、`jp-14150.working_age_share`、`jp-15100.aging_rate`、`jp-15100.census_unemployment_rate`、`jp-15100.child_population_share`、`jp-15100.households`、`jp-15100.manufacturing_workers`、`jp-15100.retail_sales_since_2012`、`jp-15100.secondary_industry_share`、`jp-15100.working_age_share`、`jp-22100.aging_rate`、`jp-22100.census_unemployment_rate`、`jp-22100.child_population_share`、`jp-22100.households`、`jp-22100.manufacturing_workers`、`jp-22100.retail_sales_since_2012`、`jp-22100.secondary_industry_share`、`jp-22100.working_age_share`、`jp-22130.aging_rate`、`jp-22130.census_unemployment_rate`、`jp-22130.child_population_share`、`jp-22130.households`、`jp-22130.manufacturing_workers`、`jp-22130.retail_sales_since_2012`、`jp-22130.secondary_industry_share`、`jp-22130.working_age_share`、`jp-23100.aging_rate`、`jp-23100.census_unemployment_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.manufacturing_workers`、`jp-23100.retail_sales_since_2012`、`jp-23100.secondary_industry_share`、`jp-23100.working_age_share`、`jp-25201.aging_rate`、`jp-25201.census_unemployment_rate`、`jp-25201.child_population_share`、`jp-25201.households`、`jp-25201.manufacturing_workers`、`jp-25201.retail_sales_since_2012`、`jp-25201.secondary_industry_share`、`jp-25201.working_age_share`、`jp-26100.aging_rate`、`jp-26100.census_unemployment_rate`、`jp-26100.child_population_share`、`jp-26100.manufacturing_workers`、`jp-26100.retail_sales_since_2012`、`jp-26100.secondary_industry_share`、`jp-26100.working_age_share`、`jp-26204.aging_rate`、`jp-26204.census_unemployment_rate`、`jp-26204.child_population_share`、`jp-26204.households`、`jp-26204.manufacturing_workers`、`jp-26204.retail_sales_since_2012`、`jp-26204.secondary_industry_share`、`jp-26204.working_age_share`、`jp-26206.aging_rate`、`jp-26206.census_unemployment_rate`、`jp-26206.child_population_share`、`jp-26206.households`、`jp-26206.manufacturing_workers`、`jp-26206.retail_sales_since_2012`、`jp-26206.secondary_industry_share`、`jp-26206.working_age_share`、`jp-26207.aging_rate`、`jp-26207.census_unemployment_rate`、`jp-26207.child_population_share`、`jp-26207.households`、`jp-26207.manufacturing_workers`、`jp-26207.retail_sales_since_2012`、`jp-26207.secondary_industry_share`、`jp-26207.working_age_share`、`jp-26208.aging_rate`、`jp-26208.census_unemployment_rate`、`jp-26208.child_population_share`、`jp-26208.households`、`jp-26208.manufacturing_workers`、`jp-26208.retail_sales_since_2012`、`jp-26208.secondary_industry_share`、`jp-26208.working_age_share`、`jp-26209.aging_rate`、`jp-26209.census_unemployment_rate`、`jp-26209.child_population_share`、`jp-26209.households`、`jp-26209.manufacturing_workers`、`jp-26209.retail_sales_since_2012`、`jp-26209.secondary_industry_share`、`jp-26209.working_age_share`、`jp-26210.aging_rate`、`jp-26210.census_unemployment_rate`、`jp-26210.child_population_share`、`jp-26210.households`、`jp-26210.manufacturing_workers`、`jp-26210.retail_sales_since_2012`、`jp-26210.secondary_industry_share`、`jp-26210.working_age_share`、`jp-26211.aging_rate`、`jp-26211.census_unemployment_rate`、`jp-26211.child_population_share`、`jp-26211.households`、`jp-26211.manufacturing_workers`、`jp-26211.retail_sales_since_2012`、`jp-26211.secondary_industry_share`、`jp-26211.working_age_share`、`jp-27100.aging_rate`、`jp-27100.census_unemployment_rate`、`jp-27100.child_population_share`、`jp-27100.manufacturing_workers`、`jp-27100.retail_sales_since_2012`、`jp-27100.secondary_industry_share`、`jp-27100.working_age_share`、`jp-27140.aging_rate`、`jp-27140.census_unemployment_rate`、`jp-27140.child_population_share`、`jp-27140.households`、`jp-27140.manufacturing_workers`、`jp-27140.retail_sales_since_2012`、`jp-27140.secondary_industry_share`、`jp-27140.working_age_share`、`jp-27203.aging_rate`、`jp-27203.census_unemployment_rate`、`jp-27203.child_population_share`、`jp-27203.manufacturing_workers`、`jp-27203.retail_sales_since_2012`、`jp-27203.secondary_industry_share`、`jp-27203.working_age_share`、`jp-27204.aging_rate`、`jp-27204.census_unemployment_rate`、`jp-27204.child_population_share`、`jp-27204.households`、`jp-27204.manufacturing_workers`、`jp-27204.retail_sales_since_2012`、`jp-27204.secondary_industry_share`、`jp-27204.working_age_share`、`jp-27205.aging_rate`、`jp-27205.census_unemployment_rate`、`jp-27205.child_population_share`、`jp-27205.households`、`jp-27205.manufacturing_workers`、`jp-27205.retail_sales_since_2012`、`jp-27205.secondary_industry_share`、`jp-27205.working_age_share`、`jp-27207.aging_rate`、`jp-27207.census_unemployment_rate`、`jp-27207.child_population_share`、`jp-27207.households`、`jp-27207.manufacturing_workers`、`jp-27207.retail_sales_since_2012`、`jp-27207.secondary_industry_share`、`jp-27207.working_age_share`、`jp-27211.aging_rate`、`jp-27211.census_unemployment_rate`、`jp-27211.child_population_share`、`jp-27211.households`、`jp-27211.manufacturing_workers`、`jp-27211.retail_sales_since_2012`、`jp-27211.secondary_industry_share`、`jp-27211.working_age_share`、`jp-27220.aging_rate`、`jp-27220.census_unemployment_rate`、`jp-27220.child_population_share`、`jp-27220.households`、`jp-27220.manufacturing_workers`、`jp-27220.retail_sales_since_2012`、`jp-27220.secondary_industry_share`、`jp-27220.working_age_share`、`jp-27224.aging_rate`、`jp-27224.census_unemployment_rate`、`jp-27224.child_population_share`、`jp-27224.manufacturing_workers`、`jp-27224.retail_sales_since_2012`、`jp-27224.secondary_industry_share`、`jp-27224.working_age_share`、`jp-27301.aging_rate`、`jp-27301.census_unemployment_rate`、`jp-27301.child_population_share`、`jp-27301.households`、`jp-27301.manufacturing_workers`、`jp-27301.retail_sales_since_2012`、`jp-27301.secondary_industry_share`、`jp-27301.working_age_share`、`jp-27321.aging_rate`、`jp-27321.census_unemployment_rate`、`jp-27321.child_population_share`、`jp-27321.households`、`jp-27321.manufacturing_workers`、`jp-27321.retail_sales_since_2012`、`jp-27321.secondary_industry_share`、`jp-27321.working_age_share`、`jp-27322.aging_rate`、`jp-27322.census_unemployment_rate`、`jp-27322.child_population_share`、`jp-27322.households`、`jp-27322.manufacturing_workers`、`jp-27322.retail_sales_since_2012`、`jp-27322.secondary_industry_share`、`jp-27322.working_age_share`、`jp-28100.aging_rate`、`jp-28100.census_unemployment_rate`、`jp-28100.child_population_share`、`jp-28100.manufacturing_workers`、`jp-28100.retail_sales_since_2012`、`jp-28100.secondary_industry_share`、`jp-28100.working_age_share`、`jp-28202.aging_rate`、`jp-28202.census_unemployment_rate`、`jp-28202.child_population_share`、`jp-28202.manufacturing_workers`、`jp-28202.retail_sales_since_2012`、`jp-28202.secondary_industry_share`、`jp-28202.working_age_share`、`jp-28204.aging_rate`、`jp-28204.census_unemployment_rate`、`jp-28204.child_population_share`、`jp-28204.manufacturing_workers`、`jp-28204.retail_sales_since_2012`、`jp-28204.secondary_industry_share`、`jp-28204.working_age_share`、`jp-28206.aging_rate`、`jp-28206.census_unemployment_rate`、`jp-28206.child_population_share`、`jp-28206.manufacturing_workers`、`jp-28206.retail_sales_since_2012`、`jp-28206.secondary_industry_share`、`jp-28206.working_age_share`、`jp-28207.aging_rate`、`jp-28207.census_unemployment_rate`、`jp-28207.child_population_share`、`jp-28207.manufacturing_workers`、`jp-28207.retail_sales_since_2012`、`jp-28207.secondary_industry_share`、`jp-28207.working_age_share`、`jp-28214.aging_rate`、`jp-28214.census_unemployment_rate`、`jp-28214.child_population_share`、`jp-28214.manufacturing_workers`、`jp-28214.retail_sales_since_2012`、`jp-28214.secondary_industry_share`、`jp-28214.working_age_share`、`jp-28217.aging_rate`、`jp-28217.census_unemployment_rate`、`jp-28217.child_population_share`、`jp-28217.manufacturing_workers`、`jp-28217.retail_sales_since_2012`、`jp-28217.secondary_industry_share`、`jp-28217.working_age_share`、`jp-28219.aging_rate`、`jp-28219.census_unemployment_rate`、`jp-28219.child_population_share`、`jp-28219.manufacturing_workers`、`jp-28219.retail_sales_since_2012`、`jp-28219.secondary_industry_share`、`jp-28219.working_age_share`、`jp-28301.aging_rate`、`jp-28301.census_unemployment_rate`、`jp-28301.child_population_share`、`jp-28301.manufacturing_workers`、`jp-28301.retail_sales_since_2012`、`jp-28301.secondary_industry_share`、`jp-28301.working_age_share`、`jp-29201.aging_rate`、`jp-29201.census_unemployment_rate`、`jp-29201.child_population_share`、`jp-29201.households`、`jp-29201.manufacturing_workers`、`jp-29201.retail_sales_since_2012`、`jp-29201.secondary_industry_share`、`jp-29201.working_age_share`、`jp-30201.aging_rate`、`jp-30201.census_unemployment_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.manufacturing_workers`、`jp-30201.retail_sales_since_2012`、`jp-30201.secondary_industry_share`、`jp-30201.working_age_share`、`jp-33100.aging_rate`、`jp-33100.census_unemployment_rate`、`jp-33100.child_population_share`、`jp-33100.households`、`jp-33100.manufacturing_workers`、`jp-33100.retail_sales_since_2012`、`jp-33100.secondary_industry_share`、`jp-33100.working_age_share`、`jp-34100.aging_rate`、`jp-34100.census_unemployment_rate`、`jp-34100.child_population_share`、`jp-34100.households`、`jp-34100.manufacturing_workers`、`jp-34100.retail_sales_since_2012`、`jp-34100.secondary_industry_share`、`jp-34100.working_age_share`、`jp-40100.aging_rate`、`jp-40100.census_unemployment_rate`、`jp-40100.child_population_share`、`jp-40100.households`、`jp-40100.manufacturing_workers`、`jp-40100.retail_sales_since_2012`、`jp-40100.secondary_industry_share`、`jp-40100.working_age_share`、`jp-40130.aging_rate`、`jp-40130.census_unemployment_rate`、`jp-40130.child_population_share`、`jp-40130.households`、`jp-40130.manufacturing_workers`、`jp-40130.retail_sales_since_2012`、`jp-40130.secondary_industry_share`、`jp-40130.working_age_share`、`jp-40203.aging_rate`、`jp-40203.census_unemployment_rate`、`jp-40203.child_population_share`、`jp-40203.households`、`jp-40203.manufacturing_workers`、`jp-40203.retail_sales_since_2012`、`jp-40203.secondary_industry_share`、`jp-40203.working_age_share`、`jp-43100.aging_rate`、`jp-43100.census_unemployment_rate`、`jp-43100.child_population_share`、`jp-43100.households`、`jp-43100.manufacturing_workers`、`jp-43100.retail_sales_since_2012`、`jp-43100.secondary_industry_share`、`jp-43100.working_age_share`、`jp-43216.aging_rate`、`jp-43216.census_unemployment_rate`、`jp-43216.child_population_share`、`jp-43216.households`、`jp-43216.manufacturing_workers`、`jp-43216.retail_sales_since_2012`、`jp-43216.secondary_industry_share`、`jp-43216.working_age_share`、`jp-43403.aging_rate`、`jp-43403.census_unemployment_rate`、`jp-43403.child_population_share`、`jp-43403.households`、`jp-43403.manufacturing_workers`、`jp-43403.retail_sales_since_2012`、`jp-43403.secondary_industry_share`、`jp-43403.working_age_share`、`jp-43404.aging_rate`、`jp-43404.census_unemployment_rate`、`jp-43404.child_population_share`、`jp-43404.households`、`jp-43404.manufacturing_workers`、`jp-43404.retail_sales_since_2012`、`jp-43404.secondary_industry_share`、`jp-43404.working_age_share`、`jp-47201.aging_rate`、`jp-47201.census_unemployment_rate`、`jp-47201.child_population_share`、`jp-47201.households`、`jp-47201.manufacturing_workers`、`jp-47201.retail_sales_since_2012`、`jp-47201.secondary_industry_share`、`jp-47201.working_age_share`、`jp-47211.aging_rate`、`jp-47211.census_unemployment_rate`、`jp-47211.child_population_share`、`jp-47211.households`、`jp-47211.manufacturing_workers`、`jp-47211.retail_sales_since_2012`、`jp-47211.secondary_industry_share`、`jp-47211.working_age_share`、`jp.census_unemployment_rate`、`jp.census_unemployment_rate_by_municipality`、`jp.manufacturing_workers`、`jp.secondary_industry_share`、`jp.secondary_industry_share_by_municipality`
- 利用条件メモ：API を使うサービスは、決められたクレジットの文を出す。短い時間に大量に呼ばないこと（規約）。ゲームからは呼ばず、開発のときに1市町につき決まった回数だけ取り、保存して使い回す。

### `oecd-data-explorer`

- 機関名：OECD（経済協力開発機構）
- 資料名：OECD Data Explorer（SDMX API）：Employment and unemployment by five-year age group and sex - indicators／Employment by activities and status (ALFS)
- URL：https://data-explorer.oecd.org/
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（OECD Terms and Conditions。2024年7月以降の公開物は CC BY 4.0 と案内されている）（https://www.oecd.org/en/about/terms-conditions.html）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：API（`scripts/toki_data/fetch_oecd.py`）、APIキー：不要
- 使うデータ：`jp.female_lfpr`、`jp.industry_employment_share`、`jp.services_employment_share`、`us-jp.female_lfpr`、`us-jp.industry_employment_share`、`us-jp.services_employment_share`、`us.female_lfpr`、`us.industry_employment_share`、`us.services_employment_share`
- 利用条件メモ：規約ページは自動アクセスを防ぐ確認画面で止まり、本文を読めていない。検索で見つかった OECD の公開物の免責表示には「2024年7月1日以降の公開物は原則 CC ライセンス、それ以前は OECD の Terms and Conditions（CC BY 4.0 に近い条件で商用・非商用に利用可）」とある。データの規約として確定するには、ブラウザで規約ページを確認する。

### `us-nces-digest`

- 機関名：U.S. Department of Education, National Center for Education Statistics（米国教育統計センター）
- 資料名：Digest of Education Statistics, Table 302.10（Recent high school completers and their enrollment in college）
- URL：https://nces.ed.gov/programs/digest/d25/tables/dt25_302.10.asp
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（米国教育省 IES のサイトの「Permission to Replicate Information」）（https://nces.ed.gov/help/）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_us_nces.py`）、APIキー：不要
- 使うデータ：`us-jp.university_enrollment`、`us.college_enrollment_rate`
- 利用条件メモ：nces.ed.gov のヘルプに「Unless stated otherwise, all information on the U.S. Department of Education's IES website at http://ies.ed.gov is in the public domain」とあるが、対象が ies.ed.gov と書かれていて、nces.ed.gov の表に当てはまるかは文面だけでは確定できない。出典は同ページの案内にならって表示する。

### `us-census-cps-households`

- 機関名：U.S. Census Bureau（米国国勢調査局）
- 資料名：Historical Households Tables, Table HH-4（Households by Size: 1960 to Present）
- URL：https://www.census.gov/data/tables/time-series/demo/families/households.html
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（Census Bureau の引用の方針）（https://www.census.gov/about/policies/citation.html）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_us_census.py`）、APIキー：不要
- 使うデータ：`us-jp.one_person_household_share`、`us.one_person_household_share`
- 利用条件メモ：引用の方針のページ（2026-12-04 に本文を確認）は出典の書き方を示すもので、利用条件（ライセンス）は書かれていない。「独自に推計した場合は、元データの出典として Census Bureau を示す」とある。

### `us-census-ecommerce`

- 機関名：U.S. Census Bureau（米国国勢調査局）
- 資料名：Quarterly Retail E-Commerce Sales（Estimated Quarterly U.S. Retail Sales, Not Adjusted）
- URL：https://www.census.gov/retail/ecommerce.html
- 取得日：2026-12-04（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（Census Bureau の引用の方針）（https://www.census.gov/about/policies/citation.html）
- 規約の確認：要確認（2026-12-04）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_us_census.py`）、APIキー：不要
- 使うデータ：`us.ecommerce_share`
- 利用条件メモ：us-census-cps-households と同じく、利用条件は確定していない。

### `worldbank-pink-sheet`

- 機関名：World Bank（世界銀行）
- 資料名：World Bank Commodity Price Data（The Pink Sheet）年次ファイル CMO-Historical-Data-Annual.xlsx
- URL：https://www.worldbank.org/en/research/commodity-markets
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（World Bank が作成したデータセットの既定。Terms of Use for Datasets の追加条件つき）（https://datacatalog.worldbank.org/public-licenses）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：World Bank Commodity Price Data（The Pink Sheet）の原油価格（Brent・Dubai・WTI の平均）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_worldbank_pink_sheet.py`）、APIキー：不要
- 使うデータ：`world.crude_oil_price`
- 利用条件メモ：Commodity Markets のページの「Using this Data」が、Data Access and Licensing（https://datacatalog.worldbank.org/public-licenses#cc-by）と Terms of use for Datasets にリンクしている。Data Access and Licensing のページには「CC-BY 4.0 ... is the default license for all Datasets produced by the World Bank itself」とある。Terms of Use for Datasets（https://www.worldbank.org/ext/en/legal/terms-conditions/datasets）：別の表示がなければ CC BY 4.0。出典は「The World Bank: データセット名: 元データ（分かれば）」の形。第三者が提供したデータは条件が違うことがある。使う「Crude oil, average」は、ファイルの説明シートで出典が World Bank 自身（Brent・Dubai・WTI の単純平均）。Pink Sheet 自身のデータカタログの項目は見つけられなかった（2026-12-05）。

### `ggdc-pwt-11`

- 機関名：Groningen Growth and Development Centre（フローニンゲン大学）
- 資料名：Penn World Table version 11.0（pwt110.xlsx）
- URL：https://www.rug.nl/ggdc/productivity/pwt/
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（Creative Commons Attribution 4.0 International）（https://creativecommons.org/licenses/by/4.0/）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：Penn World Table 11.0 の rgdpo をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_pwt.py`）、APIキー：不要
- 使うデータ：`cn.real_gdp_ppp`、`de.real_gdp_ppp`、`jp.real_gdp_ppp`、`kr.real_gdp_ppp`、`us.real_gdp_ppp`
- 利用条件メモ：GGDC の PWT 11.0 のページに「licensed under a Creative Commons Attribution 4.0 International License」とあり、利用するときは Feenstra, Inklaar & Timmer (2015) を引用するよう求めている。DataverseNL のデータセット（doi:10.34894/FABVLR、版 2.0）のライセンスも CC-BY-4.0 で、ファイルはすべて公開（restricted: false）。

### `jp-esri-sna-quarterly`

- 機関名：内閣府 経済社会総合研究所
- 資料名：国民経済計算 四半期別GDP速報（2020年基準・2008SNA）統計表一覧 実質暦年
- URL：https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/files_sokuhou.html
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国民経済計算 四半期別GDP速報（2020年基準・2008SNA）統計表一覧 実質暦年」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/files_sokuhou.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_esri_gdp.py`）、APIキー：不要
- 使うデータ：`jp.real_gdp`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。経済社会総合研究所のページの著作権表示は「© Cabinet Office, Government of Japan」。PDL1.0 では出典の記載と、加工したときはその旨の記載が必要。
- 備考：1994年からの暦年の実質GDP（2020暦年連鎖価格）。取得したのは2026年7-9月期 1次速報（2026年11月16日公表）の表。

### `jp-esri-sna-2015-retroactive`

- 機関名：内閣府 経済社会総合研究所
- 資料名：2015年（平成27年）基準支出側GDP系列簡易遡及
- URL：https://www.esri.cao.go.jp/jp/sna/data/data_list/h27_retroactive/27kani_top.html
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「2015年（平成27年）基準支出側GDP系列簡易遡及」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/h27_retroactive/27kani_top.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_esri_gdp.py`）、APIキー：不要
- 使うデータ：`jp.real_gdp`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。経済社会総合研究所のページの著作権表示は「© Cabinet Office, Government of Japan」。PDL1.0 では出典の記載と、加工したときはその旨の記載が必要。
- 備考：1980〜1994年の暦年の実質GDP（2015暦年連鎖価格）。内閣府は簡易な方法による参考系列としている。

### `jp-esri-sna-1998-68sna`

- 機関名：内閣府 経済社会総合研究所
- 資料名：1998年度国民経済計算（1990基準・68SNA）
- URL：https://www.esri.cao.go.jp/jp/sna/data/data_list/kakuhou/files/h10/12annual_report_j.html
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「1998年度国民経済計算（1990基準・68SNA）」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/kakuhou/files/h10/12annual_report_j.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_esri_gdp.py`）、APIキー：不要
- 使うデータ：`jp.real_gdp`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。経済社会総合研究所のページの著作権表示は「© Cabinet Office, Government of Japan」。PDL1.0 では出典の記載と、加工したときはその旨の記載が必要。
- 備考：1955〜1998年の暦年の実質の国内総支出（平成2暦年基準、10億円）。

### `jp-cao-annual-economic-report`

- 機関名：内閣府（旧・経済企画庁）
- 資料名：年次経済報告（経済白書）・年次経済財政報告（経済財政白書）
- URL：https://www5.cao.go.jp/keizai3/keizaiwp/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「年次経済報告」「年次経済財政報告」（内閣府）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1930-showa-depression`、`jp-1950-korean-war-boom`、`jp-1956-postwar-is-over`、`jp-1973-oil-crisis`、`jp-1985-plaza-accord`、`jp-1989-discount-rate-hikes`、`jp-1995-hollowing-out`、`world-2008-global-financial-crisis`、`world-2020-covid-19-pandemic`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。事実カードの解説は自分の言葉で書き、引用はしない。
- 備考：事実カード（出来事）の根拠に使う。各年の報告のページを取得し、根拠の言葉がページにあることを確かめてからカードを書き出す。

### `jp-cao-world-economic-report`

- 機関名：内閣府（旧・経済企画庁）
- 資料名：年次世界経済報告（世界経済白書）
- URL：https://www5.cao.go.jp/keizai3/sekaikeizaiwp/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「年次世界経済報告」（内閣府）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`cn-1978-reform-and-opening`、`cn-1988-inflation-and-tightening`、`cn-1993-overheating`、`de-1989-berlin-wall`、`de-1990-unification`、`de-1999-euro`、`kr-1965-export-industrialization`、`kr-1980-recession`、`kr-1987-democratization`、`kr-1996-oecd`、`kr-1997-currency-crisis`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。事実カードの解説は自分の言葉で書き、引用はしない。
- 備考：事実カード（出来事）の根拠に使う。各年の報告のページを取得し、根拠の言葉がページにあることを確かめてからカードを書き出す。

### `jp-cao-world-economic-trends`

- 機関名：内閣府
- 資料名：世界経済の潮流
- URL：https://www5.cao.go.jp/j-j/sekai_chouryuu/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「世界経済の潮流」（内閣府）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`cn-1979-one-child-policy`、`cn-2001-wto`、`cn-2008-stimulus`、`cn-2015-two-child-policy`、`de-2003-labour-market-reform`、`de-2011-nuclear-phase-out`、`world-2022-energy-price-surge`
- 利用条件メモ：内閣府ホームページ利用規約（令和7年3月25日現在）：掲載情報の著作権は特記のない限り内閣府に帰属し、権利表記のない限り公共データ利用規約（第1.0版）（デジタル庁）が適用される。事実カードの解説は自分の言葉で書き、引用はしない。
- 備考：事実カード（出来事）の根拠に使う。各年の報告のページを取得し、根拠の言葉がページにあることを確かめてからカードを書き出す。

### `us-frb-monetary-policy-report`

- 機関名：Board of Governors of the Federal Reserve System（連邦準備制度理事会）
- 資料名：Monetary Policy Report（金融政策報告）
- URL：https://www.federalreserve.gov/monetarypolicy/publications/mpr_default.htm
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：パブリックドメイン（FRB のウェブサイトの免責事項・著作権の案内）（https://www.federalreserve.gov/disclaimer.htm）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`world-2008-global-financial-crisis`、`world-2020-covid-19-pandemic`
- 利用条件メモ：FRB のサイトの情報はパブリックドメインで、出典として FRB を示すよう求めている（disclaimer.htm、最終更新 2024-08-02）。FRB 以外が作った資料（報告の中の他社の図など）は、その作り手の許可が要る。事実カードには FRB の文章だけを根拠に使う。
- 備考：事実カード（出来事）の根拠に使う。

### `jp-takarazuka-population-estimates`

- 機関名：兵庫県宝塚市
- 資料名：年別推計人口（昭和29年から）（nenbetus2026.xls）
- URL：https://www.city.takarazuka.hyogo.jp/1060687/1060729/1009913/index.html
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：宝塚市オープンデータ（CC BY 4.0）に準じると考えられるが、掲載ページにライセンスの表示がない（https://www.city.takarazuka.hyogo.jp/1060687/1060729/1014984/index.html）
- 規約の確認：要確認（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：宝塚市「年別推計人口（昭和29年から）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_takarazuka.py`）、APIキー：不要
- 使うデータ：`jp-28214.households`、`jp-28214.population`
- 利用条件メモ：宝塚市の「オープンデータ利用上の注意事項」では、ページに CC BY 4.0 を表示したデータを二次利用できるとしている。このファイルを載せた「統計調査」のページにはその表示がない（2026-12-05 確認）。同じ表（表2-1 人口の推移、資料 市民相談課）は、オープンデータとして公開されている「宝塚市統計書」にも載っている。生データはリポジトリに置かない。市に利用条件を問い合わせるか、統計書の表を使うかは要確認。
- 備考：各年10月1日現在の人口・世帯数（1954〜2026年）。国勢調査の年は国勢調査の値、それ以外は市の推計人口。

### `jp-takarazuka-statistical-book`

- 機関名：兵庫県宝塚市
- 資料名：宝塚市統計書（令和7年版）（tshr07.xlsx）
- URL：https://www.city.takarazuka.hyogo.jp/1060687/1060729/1009913/1018036/1063009/index.html
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（Creative Commons Attribution 4.0 International）（宝塚市オープンデータ）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：宝塚市「宝塚市統計書（令和7年版）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_takarazuka.py`）、APIキー：不要
- 使うデータ：`jp-28214-1954-takarazuka-city-founded`、`jp-28214-1987-population-200000`、`jp-28214.general_account_expenditure`、`jp-28214.general_account_revenue`、`jp-28214.population_before_city`
- 利用条件メモ：統計書のページに「このページに掲載されているデータはオープンデータ」とあり、宝塚市のオープンデータ一覧にも統計書が載っている。「オープンデータ利用上の注意事項」（rules_for_using_opendata.pdf）では、オープンデータは CC BY 4.0 で二次利用でき、編集・加工したものを宝塚市が作成したかのように公表してはいけない。表の中に第三者が権利を持つものがある場合は利用者が許諾を得る（統計書の表は総務省などの公的統計を含む）。表2-1（人口の推移）の1992年の行には令和4年の値が入っているため、人口は使わない。

### `jp-mlit-ksj-land-price`

- 機関名：国土交通省
- 資料名：国土数値情報（地価公示データ）令和7年 都府県別（L01-25_<都道府県コード>：兵庫県、関東・関西・九州の都府県）
- URL：https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-L01-2025.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（国土数値情報の利用許諾条件「オープンデータ（CC BY 4.0）」、2019年以降のデータ）（https://nlftp.mlit.go.jp/ksj/other/agreement.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国土数値情報（地価公示データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-L01-2025.html）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_ksj_land_price.py`）、APIキー：不要
- 使うデータ：`jp-01100.influence_limits`、`jp-01100.residential_land_price`、`jp-01100.residential_land_price_change`、`jp-01202.influence_limits`、`jp-01202.residential_land_price`、`jp-01202.residential_land_price_change`、`jp-01204.influence_limits`、`jp-01204.residential_land_price`、`jp-01204.residential_land_price_change`、`jp-04100.influence_limits`、`jp-04100.residential_land_price`、`jp-04100.residential_land_price_change`、`jp-08201.influence_limits`、`jp-08201.residential_land_price`、`jp-08201.residential_land_price_change`、`jp-09201.influence_limits`、`jp-09201.residential_land_price`、`jp-09201.residential_land_price_change`、`jp-10201.influence_limits`、`jp-10201.residential_land_price`、`jp-10201.residential_land_price_change`、`jp-11100.influence_limits`、`jp-11100.residential_land_price`、`jp-11100.residential_land_price_change`、`jp-12100.influence_limits`、`jp-12100.residential_land_price`、`jp-12100.residential_land_price_change`、`jp-13104.influence_limits`、`jp-13104.residential_land_price`、`jp-13104.residential_land_price_change`、`jp-13108.influence_limits`、`jp-13108.residential_land_price`、`jp-13108.residential_land_price_change`、`jp-13112.influence_limits`、`jp-13112.residential_land_price`、`jp-13112.residential_land_price_change`、`jp-14100.influence_limits`、`jp-14100.residential_land_price`、`jp-14100.residential_land_price_change`、`jp-14130.influence_limits`、`jp-14130.residential_land_price`、`jp-14130.residential_land_price_change`、`jp-14150.influence_limits`、`jp-14150.residential_land_price`、`jp-14150.residential_land_price_change`、`jp-15100.influence_limits`、`jp-15100.residential_land_price`、`jp-15100.residential_land_price_change`、`jp-22100.influence_limits`、`jp-22100.residential_land_price`、`jp-22100.residential_land_price_change`、`jp-22130.influence_limits`、`jp-22130.residential_land_price`、`jp-22130.residential_land_price_change`、`jp-23100.influence_limits`、`jp-23100.residential_land_price`、`jp-23100.residential_land_price_change`、`jp-25201.influence_limits`、`jp-25201.residential_land_price`、`jp-25201.residential_land_price_change`、`jp-26100.influence_limits`、`jp-26100.residential_land_price`、`jp-26100.residential_land_price_change`、`jp-26204.influence_limits`、`jp-26204.residential_land_price`、`jp-26204.residential_land_price_change`、`jp-26206.influence_limits`、`jp-26206.residential_land_price`、`jp-26206.residential_land_price_change`、`jp-26207.influence_limits`、`jp-26207.residential_land_price`、`jp-26207.residential_land_price_change`、`jp-26208.influence_limits`、`jp-26208.residential_land_price`、`jp-26208.residential_land_price_change`、`jp-26209.influence_limits`、`jp-26209.residential_land_price`、`jp-26209.residential_land_price_change`、`jp-26210.influence_limits`、`jp-26210.residential_land_price`、`jp-26210.residential_land_price_change`、`jp-26211.influence_limits`、`jp-26211.residential_land_price`、`jp-26211.residential_land_price_change`、`jp-27100.influence_limits`、`jp-27100.residential_land_price`、`jp-27100.residential_land_price_change`、`jp-27140.influence_limits`、`jp-27140.residential_land_price`、`jp-27140.residential_land_price_change`、`jp-27203.influence_limits`、`jp-27203.residential_land_price`、`jp-27203.residential_land_price_change`、`jp-27204.influence_limits`、`jp-27204.residential_land_price`、`jp-27204.residential_land_price_change`、`jp-27205.influence_limits`、`jp-27205.residential_land_price`、`jp-27205.residential_land_price_change`、`jp-27207.influence_limits`、`jp-27207.residential_land_price`、`jp-27207.residential_land_price_change`、`jp-27211.influence_limits`、`jp-27211.residential_land_price`、`jp-27211.residential_land_price_change`、`jp-27220.influence_limits`、`jp-27220.residential_land_price`、`jp-27220.residential_land_price_change`、`jp-27224.influence_limits`、`jp-27224.residential_land_price`、`jp-27224.residential_land_price_change`、`jp-27301.influence_limits`、`jp-27301.residential_land_price`、`jp-27301.residential_land_price_change`、`jp-27321.influence_limits`、`jp-27321.residential_land_price`、`jp-27321.residential_land_price_change`、`jp-27322.influence_limits`、`jp-27322.residential_land_price`、`jp-27322.residential_land_price_change`、`jp-28100.influence_limits`、`jp-28100.residential_land_price`、`jp-28100.residential_land_price_change`、`jp-28202.influence_limits`、`jp-28202.residential_land_price`、`jp-28202.residential_land_price_change`、`jp-28204.influence_limits`、`jp-28204.residential_land_price`、`jp-28204.residential_land_price_change`、`jp-28206.influence_limits`、`jp-28206.residential_land_price`、`jp-28206.residential_land_price_change`、`jp-28207.influence_limits`、`jp-28207.residential_land_price`、`jp-28207.residential_land_price_change`、`jp-28214.influence_limits`、`jp-28214.residential_land_price`、`jp-28214.residential_land_price_change`、`jp-28217.influence_limits`、`jp-28217.residential_land_price`、`jp-28217.residential_land_price_change`、`jp-28219.influence_limits`、`jp-28219.residential_land_price`、`jp-28219.residential_land_price_change`、`jp-28301.influence_limits`、`jp-28301.residential_land_price`、`jp-28301.residential_land_price_change`、`jp-29201.influence_limits`、`jp-29201.residential_land_price`、`jp-29201.residential_land_price_change`、`jp-30201.influence_limits`、`jp-30201.residential_land_price`、`jp-30201.residential_land_price_change`、`jp-33100.influence_limits`、`jp-33100.residential_land_price`、`jp-33100.residential_land_price_change`、`jp-34100.influence_limits`、`jp-34100.residential_land_price`、`jp-34100.residential_land_price_change`、`jp-40100.influence_limits`、`jp-40100.residential_land_price`、`jp-40100.residential_land_price_change`、`jp-40130.influence_limits`、`jp-40130.residential_land_price`、`jp-40130.residential_land_price_change`、`jp-40203.influence_limits`、`jp-40203.residential_land_price`、`jp-40203.residential_land_price_change`、`jp-43100.influence_limits`、`jp-43100.residential_land_price`、`jp-43100.residential_land_price_change`、`jp-43216.influence_limits`、`jp-43216.residential_land_price`、`jp-43216.residential_land_price_change`、`jp-43403.influence_limits`、`jp-43403.residential_land_price`、`jp-43403.residential_land_price_change`、`jp-43404.influence_limits`、`jp-43404.residential_land_price`、`jp-43404.residential_land_price_change`、`jp-47201.influence_limits`、`jp-47201.residential_land_price`、`jp-47201.residential_land_price_change`、`jp-47211.influence_limits`、`jp-47211.residential_land_price`、`jp-47211.residential_land_price_change`、`jp.residential_land_price_by_municipality`
- 利用条件メモ：データの個別ページの「使用許諾条件」は、2019年（平成31年）以降がオープンデータ（CC BY 4.0）、それ以外は非商用。2025年のファイル（各標準地の1983年からの価格を含む）だけを使う。編集・加工した情報を国が作成したかのように公表してはいけない。 P5 で関東・関西・九州の都府県のファイルを追加（2026-12-09、同じ利用許諾条件のページ）。

### `jp-cao-municipal-economy-data`

- 機関名：内閣府
- 資料名：「選択する未来」委員会 市区町村別の経済関係データ（file06.xls 小売販売額）
- URL：https://data.e-gov.go.jp/data/dataset/cao_20150109_0019
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.cao.go.jp/notice/rule.html）
- 規約の確認：確認済み（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：内閣府「市区町村別の経済関係データ」（経済産業省「商業統計調査」）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_cao_municipal.py`）、APIキー：不要
- 使うデータ：`jp-01100.influence_limits`、`jp-01100.retail_sales`、`jp-01202.influence_limits`、`jp-01202.retail_sales`、`jp-01204.influence_limits`、`jp-01204.retail_sales`、`jp-04100.influence_limits`、`jp-04100.retail_sales`、`jp-08201.influence_limits`、`jp-08201.retail_sales`、`jp-09201.influence_limits`、`jp-09201.retail_sales`、`jp-10201.influence_limits`、`jp-10201.retail_sales`、`jp-11100.influence_limits`、`jp-11100.retail_sales`、`jp-12100.influence_limits`、`jp-12100.retail_sales`、`jp-13104.influence_limits`、`jp-13104.retail_sales`、`jp-13108.influence_limits`、`jp-13108.retail_sales`、`jp-13112.influence_limits`、`jp-13112.retail_sales`、`jp-14100.influence_limits`、`jp-14100.retail_sales`、`jp-14130.influence_limits`、`jp-14130.retail_sales`、`jp-14150.influence_limits`、`jp-14150.retail_sales`、`jp-15100.influence_limits`、`jp-15100.retail_sales`、`jp-22100.influence_limits`、`jp-22100.retail_sales`、`jp-22130.influence_limits`、`jp-22130.retail_sales`、`jp-23100.influence_limits`、`jp-23100.retail_sales`、`jp-25201.influence_limits`、`jp-25201.retail_sales`、`jp-26100.influence_limits`、`jp-26100.retail_sales`、`jp-26204.influence_limits`、`jp-26204.retail_sales`、`jp-26206.influence_limits`、`jp-26206.retail_sales`、`jp-26207.influence_limits`、`jp-26207.retail_sales`、`jp-26208.influence_limits`、`jp-26208.retail_sales`、`jp-26209.influence_limits`、`jp-26209.retail_sales`、`jp-26210.influence_limits`、`jp-26210.retail_sales`、`jp-26211.influence_limits`、`jp-26211.retail_sales`、`jp-27100.influence_limits`、`jp-27100.retail_sales`、`jp-27140.influence_limits`、`jp-27140.retail_sales`、`jp-27203.influence_limits`、`jp-27203.retail_sales`、`jp-27204.influence_limits`、`jp-27204.retail_sales`、`jp-27205.influence_limits`、`jp-27205.retail_sales`、`jp-27207.influence_limits`、`jp-27207.retail_sales`、`jp-27211.influence_limits`、`jp-27211.retail_sales`、`jp-27220.influence_limits`、`jp-27220.retail_sales`、`jp-27224.influence_limits`、`jp-27224.retail_sales`、`jp-27301.influence_limits`、`jp-27301.retail_sales`、`jp-27321.influence_limits`、`jp-27321.retail_sales`、`jp-27322.influence_limits`、`jp-27322.retail_sales`、`jp-28100.influence_limits`、`jp-28100.retail_sales`、`jp-28202.influence_limits`、`jp-28202.retail_sales`、`jp-28204.influence_limits`、`jp-28204.retail_sales`、`jp-28206.influence_limits`、`jp-28206.retail_sales`、`jp-28207.influence_limits`、`jp-28207.retail_sales`、`jp-28214.influence_limits`、`jp-28214.retail_sales`、`jp-28217.influence_limits`、`jp-28217.retail_sales`、`jp-28219.influence_limits`、`jp-28219.retail_sales`、`jp-28301.influence_limits`、`jp-28301.retail_sales`、`jp-29201.influence_limits`、`jp-29201.retail_sales`、`jp-30201.influence_limits`、`jp-30201.retail_sales`、`jp-33100.influence_limits`、`jp-33100.retail_sales`、`jp-34100.influence_limits`、`jp-34100.retail_sales`、`jp-40100.influence_limits`、`jp-40100.retail_sales`、`jp-40130.influence_limits`、`jp-40130.retail_sales`、`jp-40203.influence_limits`、`jp-40203.retail_sales`、`jp-43100.influence_limits`、`jp-43100.retail_sales`、`jp-43216.influence_limits`、`jp-43216.retail_sales`、`jp-43403.influence_limits`、`jp-43403.retail_sales`、`jp-43404.influence_limits`、`jp-43404.retail_sales`、`jp-47201.influence_limits`、`jp-47201.retail_sales`、`jp-47211.influence_limits`、`jp-47211.retail_sales`
- 利用条件メモ：内閣府ホームページの掲載情報には、権利表記のない限り公共データ利用規約（第1.0版）が適用される（jp-esri-sna-1998-68sna と同じ規約、2026-12-05 確認）。e-Gov データポータルの登録では CC BY。元の統計は経済産業省の商業統計調査。

### `jp-takarazuka-press-release`

- 機関名：兵庫県宝塚市
- 資料名：宝塚市 記者発表資料
- URL：https://www.city.takarazuka.hyogo.jp/
- 取得日：2026-12-05（データファイルに記録された取得日のうち最新）
- ライセンス：宝塚市ホームページの掲載資料（利用条件の表示なし）（https://www.city.takarazuka.hyogo.jp/aboutus/index.html）
- 規約の確認：要確認（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28214-1970-nakayamadai-new-town`
- 利用条件メモ：記者発表資料のページにはライセンスの表示がない（2026-12-05 確認）。事実カードでは、資料に書かれた事実（年・面積・人口など）を自分の言葉で書き、文章は引用しない。生データ（PDF）はリポジトリに置かない。

### `jp-ndma-website`

- 機関名：防災庁（旧・内閣府（防災担当））
- 資料名：防災庁ウェブサイト（防災情報のページ）：災害対応資料集、阪神・淡路大震災教訓情報資料集
- URL：https://www.bousai.go.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：防災庁ウェブサイトの掲載情報（利用規約・ライセンスの表示なし）（https://www.bousai.go.jp/notice.html）
- 規約の確認：要確認（2026-12-05）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1923-great-kanto-earthquake`、`jp-28-1995-hanshin-awaji-earthquake`、`jp-28100-1995-earthquake-damage`、`jp-28100.earthquake_houses_destroyed`、`jp-28100.earthquake_houses_half_destroyed`、`jp-28202-1995-earthquake-damage`、`jp-28202.earthquake_houses_destroyed`、`jp-28202.earthquake_houses_half_destroyed`、`jp-28204-1995-earthquake-damage`、`jp-28204.earthquake_houses_destroyed`、`jp-28204.earthquake_houses_half_destroyed`、`jp-28206-1995-earthquake-damage`、`jp-28206.earthquake_houses_destroyed`、`jp-28206.earthquake_houses_half_destroyed`、`jp-28207-1995-earthquake-damage`、`jp-28207.earthquake_houses_destroyed`、`jp-28207.earthquake_houses_half_destroyed`、`jp-28214-1995-earthquake-damage`、`jp-28214.earthquake_houses_destroyed`、`jp-28214.earthquake_houses_half_destroyed`、`jp-28217-1995-earthquake-damage`、`jp-28217.earthquake_houses_destroyed`、`jp-28217.earthquake_houses_half_destroyed`、`jp-33-2018-july-heavy-rain`、`jp-34-2018-july-heavy-rain`、`jp-43-2016-kumamoto-earthquake`
- 利用条件メモ：「このホームページについて」（2026-12-05 確認）にはリンク・免責の定めはあるが、著作権・二次利用の定めがない。防災庁は2026年11月2日に設置され、それまでのページは内閣府（防災担当）が作成したもの。事実カードでは、ページに書かれた事実（日時・規模・被害の数）を自分の言葉で書き、文章は引用しない。生データ（HTML）はリポジトリに置かない。

### `jp-stat-family-income-expenditure-survey`

- 機関名：総務省統計局
- 資料名：家計調査 長期時系列表（用途分類：収入及び支出金額 二人以上の世帯（2000年～））
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200561&tstat=000000330001
- 取得日：2026-12-06（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「家計調査 長期時系列表」（総務省統計局）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_household_survey.py`）、APIキー：不要
- 使うデータ：`jp.household_consumption`、`jp.household_size`

### `jp-mhlw-wage-structure-survey`

- 機関名：厚生労働省
- 資料名：賃金構造基本統計調査（令和7年）一般労働者 産業大分類 第1表、雇用形態別 第1表
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00450091&tstat=000001011429
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「賃金構造基本統計調査」（厚生労働省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_wage_structure.py`）、APIキー：不要
- 使うデータ：`jp.annual_earnings_by_age_education`、`jp.annual_earnings_by_age_employment_firm_size`、`jp.annual_earnings_by_age_industry`

### `jp-mic-input-output-table`

- 機関名：総務省
- 資料名：令和2年（2020年）産業連関表 最終需要項目別粗付加価値誘発額（ひな型分類表）
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200603&tstat=000001218140
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「産業連関表」（総務省など10府省庁）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_input_output.py`）、APIキー：不要
- 使うデータ：`jp.value_added_by_industry_and_demand`

### `jp-mhlw-employment-referrals`

- 機関名：厚生労働省
- 資料名：職業安定業務統計（一般職業紹介状況）長期時系列表 第1表 労働市場関係指標
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00450222&tstat=000001020327
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「職業安定業務統計」（厚生労働省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_job_openings.py`）、APIキー：不要
- 使うデータ：`jp.job_openings_ratio`
- 利用条件メモ：長期時系列表は毎月新しい statInfId で出し直される。スクリプトは取得した版の ID を固定して使う。

### `jp-mof-tax-policy`

- 機関名：財務省
- 資料名：税制についての資料（所得税の税率構造の推移ほか）
- URL：https://www.mof.go.jp/tax_policy/summary/income/b02.htm
- 取得日：2026-12-06（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mof.go.jp/about_mof/notice/index.html）
- 規約の確認：確認済み（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：財務省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.income_tax`
- 利用条件メモ：「著作権・リンク等について」（2026-12-06 確認）で、特記のない限り PDL1.0 が適用されるとされている。PDF は編集禁止の暗号化がかかっているが、文字の抽出（コピー）は許可されている。

### `jp-mof-fiscal-history`

- 機関名：財務省 財務総合政策研究所
- 資料名：平成財政史―平成元～12年度 第4巻 租税（第2章 第3節・第3章 第3節「所得税その2」住宅税制）
- URL：https://www.mof.go.jp/pri/publication/policy_history/series/h1-12/4_2_3.pdf
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mof.go.jp/about_mof/notice/index.html）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：財務省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.housing_loan_deduction`
- 利用条件メモ：財務省ウェブサイトの「著作権について」で、特記のない限り PDL1.0。PDF に別の権利表記は見当たらない。使うのは制度の数値（事実）だけ。PDF のフォントに文字の対応表がないので、CID を JIS X 0208 の並びで文字に戻して照合する（scripts/toki_data/documents.py）。

### `jp-nta-tax-answer`

- 機関名：国税庁
- 資料名：タックスアンサー（No.1199 基礎控除、No.1410 給与所得控除、No.2260 所得税の税率）
- URL：https://www.nta.go.jp/taxes/shiraberu/taxanswer/index2.htm
- 取得日：2026-12-06（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.nta.go.jp/chuijiko/copy.htm）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：国税庁ホームページの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.basic_deduction`、`jp.employment_income_deduction`、`jp.income_tax`、`jp.reconstruction_surtax`
- 利用条件メモ：「国税庁ホームページの利用規約」（2026-12-09 確認）で、権利表記のない限り PDL1.0 に準拠した利用条件で利用できるとされている（以前の著作権のページ /chosaku/index.htm は今はない）。

### `jp-nta-housing-loan-deduction`

- 機関名：国税庁
- 資料名：住宅借入金等特別控除の資料（国税庁 情報「住宅借入金(取得)等特別控除の変遷」ほか、年末調整のしかた〔参考〕控除限度額等の一覧表、タックスアンサー No.1211-1・1212・1213）
- URL：https://www.nta.go.jp/taxes/shiraberu/taxanswer/shotoku/1211-1.htm
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.nta.go.jp/chuijiko/copy.htm）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：国税庁ホームページの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.housing_loan_deduction`
- 利用条件メモ：居住年ごとの控除の率・年末残高の上限・控除期間を、scripts/build_institutions.py で根拠の言葉を照合して取る（P5）。

### `jp-mic-local-tax`

- 機関名：総務省
- 資料名：地方税制度（やさしい地方税 個人住民税、個人住民税の資料、個人住民税の住宅ローン控除）
- URL：https://www.soumu.go.jp/main_sosiki/jichi_zeisei/czaisei/czaisei_seido/150790_06.html
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：総務省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.housing_loan_deduction`、`jp.resident_tax`、`jp.resident_tax_basic_deduction`
- 利用条件メモ：「著作権について」（2026-12-06 確認）で、権利表記のない限り PDL1.0 に準拠した利用条件で利用できるとされている。

### `jp-mic-local-government-codes`

- 機関名：総務省
- 資料名：全国地方公共団体コード（都道府県コード及び市区町村コード、令和6年1月1日現在）
- URL：https://www.soumu.go.jp/denshijiti/code.html
- 取得日：2026-12-08（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-09）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：総務省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/municipal_codes.py`）、APIキー：不要
- 使うデータ：`jp.municipal_boundaries`、`jp.residential_building_cost_non_wood`、`jp.residential_building_cost_wood`、`jp.residential_land_price_by_municipality`
- 利用条件メモ：「著作権について」で、権利表記のない限り PDL1.0 に準拠した利用条件で利用できるとされている（jp-mic-local-tax と同じページ、2026-12-09 確認）。市区町村コードと名前の対応だけに使う。

### `jp-mhlw-website`

- 機関名：厚生労働省
- 資料名：厚生労働省ウェブサイト（雇用保険料率のお知らせ、年金制度改正の資料）
- URL：https://www.mhlw.go.jp/stf/seisakunitsuite/bunya/0000108634.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.mhlw.go.jp/chosakuken/index.html）
- 規約の確認：確認済み（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：厚生労働省ウェブサイトの資料を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp-1961-universal-pension`、`jp.employment_insurance`、`jp.old_age_pension`、`jp.welfare_pension_insurance`
- 利用条件メモ：「著作権について」（2026-12-06 確認）で、権利表記のない限り PDL1.0 に準拠した利用条件で利用できるとされている。

### `jp-nenkin-website`

- 機関名：日本年金機構
- 資料名：日本年金機構ウェブサイト（厚生年金保険料率の変遷、厚生年金保険の保険料）
- URL：https://www.nenkin.go.jp/service/kounen/hokenryo/ryogaku/20140710.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：日本年金機構ホームページの利用条件（未確認）（https://www.nenkin.go.jp/）
- 規約の確認：要確認（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.old_age_pension`、`jp.old_age_pension_birth_cohort`、`jp.welfare_pension_insurance`
- 利用条件メモ：利用条件のページを見つけられていない。ゲームでは料率の数値を計算に使うだけで、資料の文章は載せない。生データ（PDF・HTML）はリポジトリに置かない。

### `jp-kyoukaikenpo-website`

- 機関名：全国健康保険協会（協会けんぽ）
- 資料名：都道府県毎の保険料率（平成24年度～令和8年度）
- URL：https://www.kyoukaikenpo.or.jp/about/business/insurance_rate/rate_prefectures/
- 取得日：2026-12-06（データファイルに記録された取得日のうち最新）
- ライセンス：全国健康保険協会ホームページの利用条件（未確認）（https://www.kyoukaikenpo.or.jp/）
- 規約の確認：要確認（2026-12-06）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp-01.health_insurance`、`jp-04.health_insurance`、`jp-08.health_insurance`、`jp-09.health_insurance`、`jp-10.health_insurance`、`jp-11.health_insurance`、`jp-12.health_insurance`、`jp-13.health_insurance`、`jp-14.health_insurance`、`jp-15.health_insurance`、`jp-22.health_insurance`、`jp-23.health_insurance`、`jp-25.health_insurance`、`jp-26.health_insurance`、`jp-27.health_insurance`、`jp-28.health_insurance`、`jp-29.health_insurance`、`jp-30.health_insurance`、`jp-33.health_insurance`、`jp-34.health_insurance`、`jp-40.health_insurance`、`jp-43.health_insurance`、`jp-47.health_insurance`
- 利用条件メモ：利用条件のページを見つけられていない（公的機関だが政府ではないので、政府標準利用規約は当てはまらない）。ゲームでは兵庫支部の料率の数値を計算に使うだけで、ページの文章は載せない。生データ（HTML）はリポジトリに置かない。

### `jp-mlit-ksj-administrative-areas`

- 機関名：国土交通省
- 資料名：国土数値情報（行政区域データ）2025年（令和7年1月1日時点）都府県別（N03-20250101_<都道府県コード>：関東・関西・九州の都府県）
- URL：https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：国土数値情報ダウンロードサイトコンテンツ利用規約（政府標準利用規約準拠版）（データの個別ページの使用許諾条件「オープンデータ（CC_BY_4.0）」）（https://nlftp.mlit.go.jp/ksj/other/agreement_01.html）
- 規約の確認：確認済み（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国土数値情報（行政区域データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_ksj_geo.py`）、APIキー：不要
- 使うデータ：`jp.municipal_boundaries`
- 利用条件メモ：利用規約はCC BY 4.0と互換で、商用利用・複製・再配布・加工ができる（出典と加工の表示が必要）。地図の表示用に線を間引いて使う。編集・加工した情報を国が作成したかのように公表してはいけない。

### `jp-mlit-ksj-did`

- 機関名：国土交通省
- 資料名：国土数値情報（人口集中地区データ）1995〜2020年 都府県別（A16-<年>_<都道府県コード>：関東・関西・九州の都府県）
- URL：https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A16-2020.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：国土数値情報ダウンロードサイトコンテンツ利用規約（政府標準利用規約準拠版）（データの個別ページの使用許諾条件「1995年（平成7年）以降：商用可」）（https://nlftp.mlit.go.jp/ksj/other/agreement_01.html）
- 規約の確認：確認済み（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「国土数値情報（人口集中地区データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A16-2020.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_ksj_geo.py`）、APIキー：不要
- 使うデータ：`jp.did_1995`、`jp.did_2000`、`jp.did_2005`、`jp.did_2010`、`jp.did_2015`、`jp.did_2020`
- 利用条件メモ：1995年以降のデータだけを使う。1990年以前は「非商用」（旧利用約款準拠版。写しの再配布ができない）なので使わない（data/TODO.md）。地図の表示用に線を間引いて使う。

### `jp-gsi-tiles`

- 機関名：国土地理院
- 資料名：地理院タイル（淡色地図、標高タイル DEM10B PNG形式）
- URL：https://maps.gsi.go.jp/development/ichiran.html
- 取得日：2026-12-26（データファイルに記録された取得日のうち最新）
- ライセンス：国土地理院コンテンツ利用規約（地理院タイル一覧の「地理院タイルのご利用について」）（https://www.gsi.go.jp/kikakuchousei/kikakuchousei40182.html）
- 規約の確認：確認済み（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：API（`scripts/toki_data/fetch_jp_ksj_geo.py`）、APIキー：不要
- 使うデータ：`jp.gsi_basemap`
- 利用条件メモ：ウェブサイトやアプリでリアルタイムに読み込んで使う場合は、出典（「国土地理院」または「地理院タイル」等）と地理院タイル一覧ページへのリンクを書けば申請は要らない。淡色地図のズームレベル5〜8（小縮尺地図）を使うときは、GEBCO・海上保安庁・VMAP0 の出所も合わせて明示する（文面は data/countries/jp/geo/basemap.json）。タイルはリポジトリに置かない（画面がその場で読み込む。確認用の見本のタイルだけ data/raw/ に保存する）。

### `jp-ipss-population-projection-2023`

- 機関名：国立社会保障・人口問題研究所
- 資料名：日本の将来推計人口（令和5年推計）結果表（総人口・年齢3区分、合計特殊出生率の仮定値、将来生命表、長期参考推計）
- URL：https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/pp_zenkoku2023.asp
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」）（https://www.ipss.go.jp/site-ad/link/anlink.html）
- 規約の確認：確認済み（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「日本の将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/pp_zenkoku2023.asp）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_projections.py`）、APIキー：不要
- 使うデータ：`countries/jp/projections/aging_rate.high.json`、`countries/jp/projections/aging_rate.low.json`、`countries/jp/projections/aging_rate.medium.json`、`countries/jp/projections/population.high.json`、`countries/jp/projections/population.low.json`、`countries/jp/projections/population.medium.json`、`countries/jp/projections/total_fertility_rate.high.json`、`countries/jp/projections/total_fertility_rate.low.json`、`countries/jp/projections/total_fertility_rate.medium.json`、`countries/jp/projections/working_age_share.high.json`、`countries/jp/projections/working_age_share.low.json`、`countries/jp/projections/working_age_share.medium.json`、`jp.mortality`
- 利用条件メモ：「当ホームページで公開している情報は…権利表記の記載がない限り公共データ利用規約（第1.0版）に準拠した利用条件の下で利用できる」と書かれている（2026-12-26 確認）。加工して使うときは加工したことを書き、国が作成したかのように見せない。高齢化率・生産年齢人口の割合は、表の人口（千人）から計算した。
- 備考：推計の本体は2070年まで。2071〜2120年の長期参考推計は「出生率、出生性比、生残率、国際人口移動率は2071年以降一定とした」（結果の概要 p.12）機械的な延長なので、ゲームでは extrapolation として扱う（2026-12-27 確認）。将来生命表（表7）は主人公の寿命の判定に使う。

### `jp-ipss-mortality-database`

- 機関名：国立社会保障・人口問題研究所
- 資料名：日本版死亡データベース（全国の男女別の生命表、1歳×1年、ver.005_003）
- URL：https://www.ipss.go.jp/p-toukei/JMD/index.asp
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」）（https://www.ipss.go.jp/site-ad/link/anlink.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：国立社会保障・人口問題研究所「日本版死亡データベース」（https://www.ipss.go.jp/p-toukei/JMD/index.asp）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_mortality.py`）、APIキー：不要
- 使うデータ：`jp.mortality`
- 利用条件メモ：日本版死亡データベースの「利用許諾条件」に、だれでも無料で使え、著作権は「サイトのご利用にあたって」（PDL1.0）に従い、研究の成果には引用を明記することと書かれている（https://www.ipss.go.jp/p-toukei/JMD/agreement.html、2026-12-27 確認）。クレジットにはダウンロードした日も書く。公式の生命表（厚生労働省）とは作り方が違うので、値は同じにならない。

### `jp-ipss-regional-projection-2023`

- 機関名：国立社会保障・人口問題研究所
- 資料名：日本の地域別将来推計人口（令和5年推計）推計結果（市区町村別、男女・年齢5歳階級別）
- URL：https://www.ipss.go.jp/pp-shicyoson/j/shicyoson23/t-page.asp
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（国立社会保障・人口問題研究所「サイトのご利用にあたって」）（https://www.ipss.go.jp/site-ad/link/anlink.html）
- 規約の確認：確認済み（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「日本の地域別将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-shicyoson/j/shicyoson23/t-page.asp）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_projections.py`）、APIキー：不要
- 使うデータ：`regions/jp-aichi-nagoya/projections/aging_rate.medium.json`、`regions/jp-aichi-nagoya/projections/child_population_share.medium.json`、`regions/jp-aichi-nagoya/projections/population.medium.json`、`regions/jp-aichi-nagoya/projections/working_age_share.medium.json`、`regions/jp-chiba-chiba/projections/aging_rate.medium.json`、`regions/jp-chiba-chiba/projections/child_population_share.medium.json`、`regions/jp-chiba-chiba/projections/population.medium.json`、`regions/jp-chiba-chiba/projections/working_age_share.medium.json`、`regions/jp-fukuoka-fukuoka/projections/aging_rate.medium.json`、`regions/jp-fukuoka-fukuoka/projections/child_population_share.medium.json`、`regions/jp-fukuoka-fukuoka/projections/population.medium.json`、`regions/jp-fukuoka-fukuoka/projections/working_age_share.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/aging_rate.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/child_population_share.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/population.medium.json`、`regions/jp-fukuoka-kitakyushu/projections/working_age_share.medium.json`、`regions/jp-fukuoka-kurume/projections/aging_rate.medium.json`、`regions/jp-fukuoka-kurume/projections/child_population_share.medium.json`、`regions/jp-fukuoka-kurume/projections/population.medium.json`、`regions/jp-fukuoka-kurume/projections/working_age_share.medium.json`、`regions/jp-gunma-maebashi/projections/aging_rate.medium.json`、`regions/jp-gunma-maebashi/projections/child_population_share.medium.json`、`regions/jp-gunma-maebashi/projections/population.medium.json`、`regions/jp-gunma-maebashi/projections/working_age_share.medium.json`、`regions/jp-hanshin-amagasaki/projections/aging_rate.medium.json`、`regions/jp-hanshin-amagasaki/projections/child_population_share.medium.json`、`regions/jp-hanshin-amagasaki/projections/population.medium.json`、`regions/jp-hanshin-amagasaki/projections/working_age_share.medium.json`、`regions/jp-hanshin-ashiya/projections/aging_rate.medium.json`、`regions/jp-hanshin-ashiya/projections/child_population_share.medium.json`、`regions/jp-hanshin-ashiya/projections/population.medium.json`、`regions/jp-hanshin-ashiya/projections/working_age_share.medium.json`、`regions/jp-hanshin-inagawa/projections/aging_rate.medium.json`、`regions/jp-hanshin-inagawa/projections/child_population_share.medium.json`、`regions/jp-hanshin-inagawa/projections/population.medium.json`、`regions/jp-hanshin-inagawa/projections/working_age_share.medium.json`、`regions/jp-hanshin-itami/projections/aging_rate.medium.json`、`regions/jp-hanshin-itami/projections/child_population_share.medium.json`、`regions/jp-hanshin-itami/projections/population.medium.json`、`regions/jp-hanshin-itami/projections/working_age_share.medium.json`、`regions/jp-hanshin-kawanishi/projections/aging_rate.medium.json`、`regions/jp-hanshin-kawanishi/projections/child_population_share.medium.json`、`regions/jp-hanshin-kawanishi/projections/population.medium.json`、`regions/jp-hanshin-kawanishi/projections/working_age_share.medium.json`、`regions/jp-hanshin-nishinomiya/projections/aging_rate.medium.json`、`regions/jp-hanshin-nishinomiya/projections/child_population_share.medium.json`、`regions/jp-hanshin-nishinomiya/projections/population.medium.json`、`regions/jp-hanshin-nishinomiya/projections/working_age_share.medium.json`、`regions/jp-hanshin-sanda/projections/aging_rate.medium.json`、`regions/jp-hanshin-sanda/projections/child_population_share.medium.json`、`regions/jp-hanshin-sanda/projections/population.medium.json`、`regions/jp-hanshin-sanda/projections/working_age_share.medium.json`、`regions/jp-hanshin/projections/aging_rate.medium.json`、`regions/jp-hanshin/projections/child_population_share.medium.json`、`regions/jp-hanshin/projections/population.medium.json`、`regions/jp-hanshin/projections/working_age_share.medium.json`、`regions/jp-hiroshima-hiroshima/projections/aging_rate.medium.json`、`regions/jp-hiroshima-hiroshima/projections/child_population_share.medium.json`、`regions/jp-hiroshima-hiroshima/projections/population.medium.json`、`regions/jp-hiroshima-hiroshima/projections/working_age_share.medium.json`、`regions/jp-hokkaido-asahikawa/projections/aging_rate.medium.json`、`regions/jp-hokkaido-asahikawa/projections/child_population_share.medium.json`、`regions/jp-hokkaido-asahikawa/projections/population.medium.json`、`regions/jp-hokkaido-asahikawa/projections/working_age_share.medium.json`、`regions/jp-hokkaido-hakodate/projections/aging_rate.medium.json`、`regions/jp-hokkaido-hakodate/projections/child_population_share.medium.json`、`regions/jp-hokkaido-hakodate/projections/population.medium.json`、`regions/jp-hokkaido-hakodate/projections/working_age_share.medium.json`、`regions/jp-hokkaido-sapporo/projections/aging_rate.medium.json`、`regions/jp-hokkaido-sapporo/projections/child_population_share.medium.json`、`regions/jp-hokkaido-sapporo/projections/population.medium.json`、`regions/jp-hokkaido-sapporo/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/population.medium.json`、`regions/jp-hokusetsu-ibaraki/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-ikeda/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-ikeda/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-ikeda/projections/population.medium.json`、`regions/jp-hokusetsu-ikeda/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-minoh/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-minoh/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-minoh/projections/population.medium.json`、`regions/jp-hokusetsu-minoh/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-nose/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-nose/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-nose/projections/population.medium.json`、`regions/jp-hokusetsu-nose/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-settsu/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-settsu/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-settsu/projections/population.medium.json`、`regions/jp-hokusetsu-settsu/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/population.medium.json`、`regions/jp-hokusetsu-shimamoto/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-suita/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-suita/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-suita/projections/population.medium.json`、`regions/jp-hokusetsu-suita/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/population.medium.json`、`regions/jp-hokusetsu-takatsuki/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/population.medium.json`、`regions/jp-hokusetsu-toyonaka/projections/working_age_share.medium.json`、`regions/jp-hokusetsu-toyono/projections/aging_rate.medium.json`、`regions/jp-hokusetsu-toyono/projections/child_population_share.medium.json`、`regions/jp-hokusetsu-toyono/projections/population.medium.json`、`regions/jp-hokusetsu-toyono/projections/working_age_share.medium.json`、`regions/jp-hyogo-kobe/projections/aging_rate.medium.json`、`regions/jp-hyogo-kobe/projections/child_population_share.medium.json`、`regions/jp-hyogo-kobe/projections/population.medium.json`、`regions/jp-hyogo-kobe/projections/working_age_share.medium.json`、`regions/jp-ibaraki-mito/projections/aging_rate.medium.json`、`regions/jp-ibaraki-mito/projections/child_population_share.medium.json`、`regions/jp-ibaraki-mito/projections/population.medium.json`、`regions/jp-ibaraki-mito/projections/working_age_share.medium.json`、`regions/jp-kanagawa-kawasaki/projections/aging_rate.medium.json`、`regions/jp-kanagawa-kawasaki/projections/child_population_share.medium.json`、`regions/jp-kanagawa-kawasaki/projections/population.medium.json`、`regions/jp-kanagawa-kawasaki/projections/working_age_share.medium.json`、`regions/jp-kanagawa-sagamihara/projections/aging_rate.medium.json`、`regions/jp-kanagawa-sagamihara/projections/child_population_share.medium.json`、`regions/jp-kanagawa-sagamihara/projections/population.medium.json`、`regions/jp-kanagawa-sagamihara/projections/working_age_share.medium.json`、`regions/jp-kanagawa-yokohama/projections/aging_rate.medium.json`、`regions/jp-kanagawa-yokohama/projections/child_population_share.medium.json`、`regions/jp-kanagawa-yokohama/projections/population.medium.json`、`regions/jp-kanagawa-yokohama/projections/working_age_share.medium.json`、`regions/jp-kumamoto-kikuyo/projections/aging_rate.medium.json`、`regions/jp-kumamoto-kikuyo/projections/child_population_share.medium.json`、`regions/jp-kumamoto-kikuyo/projections/population.medium.json`、`regions/jp-kumamoto-kikuyo/projections/working_age_share.medium.json`、`regions/jp-kumamoto-koshi/projections/aging_rate.medium.json`、`regions/jp-kumamoto-koshi/projections/child_population_share.medium.json`、`regions/jp-kumamoto-koshi/projections/population.medium.json`、`regions/jp-kumamoto-koshi/projections/working_age_share.medium.json`、`regions/jp-kumamoto-kumamoto/projections/aging_rate.medium.json`、`regions/jp-kumamoto-kumamoto/projections/child_population_share.medium.json`、`regions/jp-kumamoto-kumamoto/projections/population.medium.json`、`regions/jp-kumamoto-kumamoto/projections/working_age_share.medium.json`、`regions/jp-kumamoto-ozu/projections/aging_rate.medium.json`、`regions/jp-kumamoto-ozu/projections/child_population_share.medium.json`、`regions/jp-kumamoto-ozu/projections/population.medium.json`、`regions/jp-kumamoto-ozu/projections/working_age_share.medium.json`、`regions/jp-kyoto-joyo/projections/aging_rate.medium.json`、`regions/jp-kyoto-joyo/projections/child_population_share.medium.json`、`regions/jp-kyoto-joyo/projections/population.medium.json`、`regions/jp-kyoto-joyo/projections/working_age_share.medium.json`、`regions/jp-kyoto-kameoka/projections/aging_rate.medium.json`、`regions/jp-kyoto-kameoka/projections/child_population_share.medium.json`、`regions/jp-kyoto-kameoka/projections/population.medium.json`、`regions/jp-kyoto-kameoka/projections/working_age_share.medium.json`、`regions/jp-kyoto-kyotanabe/projections/aging_rate.medium.json`、`regions/jp-kyoto-kyotanabe/projections/child_population_share.medium.json`、`regions/jp-kyoto-kyotanabe/projections/population.medium.json`、`regions/jp-kyoto-kyotanabe/projections/working_age_share.medium.json`、`regions/jp-kyoto-kyoto/projections/aging_rate.medium.json`、`regions/jp-kyoto-kyoto/projections/child_population_share.medium.json`、`regions/jp-kyoto-kyoto/projections/population.medium.json`、`regions/jp-kyoto-kyoto/projections/working_age_share.medium.json`、`regions/jp-kyoto-muko/projections/aging_rate.medium.json`、`regions/jp-kyoto-muko/projections/child_population_share.medium.json`、`regions/jp-kyoto-muko/projections/population.medium.json`、`regions/jp-kyoto-muko/projections/working_age_share.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/aging_rate.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/child_population_share.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/population.medium.json`、`regions/jp-kyoto-nagaokakyo/projections/working_age_share.medium.json`、`regions/jp-kyoto-uji/projections/aging_rate.medium.json`、`regions/jp-kyoto-uji/projections/child_population_share.medium.json`、`regions/jp-kyoto-uji/projections/population.medium.json`、`regions/jp-kyoto-uji/projections/working_age_share.medium.json`、`regions/jp-kyoto-yawata/projections/aging_rate.medium.json`、`regions/jp-kyoto-yawata/projections/child_population_share.medium.json`、`regions/jp-kyoto-yawata/projections/population.medium.json`、`regions/jp-kyoto-yawata/projections/working_age_share.medium.json`、`regions/jp-miyagi-sendai/projections/aging_rate.medium.json`、`regions/jp-miyagi-sendai/projections/child_population_share.medium.json`、`regions/jp-miyagi-sendai/projections/population.medium.json`、`regions/jp-miyagi-sendai/projections/working_age_share.medium.json`、`regions/jp-nara-nara/projections/aging_rate.medium.json`、`regions/jp-nara-nara/projections/child_population_share.medium.json`、`regions/jp-nara-nara/projections/population.medium.json`、`regions/jp-nara-nara/projections/working_age_share.medium.json`、`regions/jp-niigata-niigata/projections/aging_rate.medium.json`、`regions/jp-niigata-niigata/projections/child_population_share.medium.json`、`regions/jp-niigata-niigata/projections/population.medium.json`、`regions/jp-niigata-niigata/projections/working_age_share.medium.json`、`regions/jp-okayama-okayama/projections/aging_rate.medium.json`、`regions/jp-okayama-okayama/projections/child_population_share.medium.json`、`regions/jp-okayama-okayama/projections/population.medium.json`、`regions/jp-okayama-okayama/projections/working_age_share.medium.json`、`regions/jp-okinawa-naha/projections/aging_rate.medium.json`、`regions/jp-okinawa-naha/projections/child_population_share.medium.json`、`regions/jp-okinawa-naha/projections/population.medium.json`、`regions/jp-okinawa-naha/projections/working_age_share.medium.json`、`regions/jp-okinawa-okinawa/projections/aging_rate.medium.json`、`regions/jp-okinawa-okinawa/projections/child_population_share.medium.json`、`regions/jp-okinawa-okinawa/projections/population.medium.json`、`regions/jp-okinawa-okinawa/projections/working_age_share.medium.json`、`regions/jp-osaka-osaka/projections/aging_rate.medium.json`、`regions/jp-osaka-osaka/projections/child_population_share.medium.json`、`regions/jp-osaka-osaka/projections/population.medium.json`、`regions/jp-osaka-osaka/projections/working_age_share.medium.json`、`regions/jp-osaka-sakai/projections/aging_rate.medium.json`、`regions/jp-osaka-sakai/projections/child_population_share.medium.json`、`regions/jp-osaka-sakai/projections/population.medium.json`、`regions/jp-osaka-sakai/projections/working_age_share.medium.json`、`regions/jp-saitama-saitama/projections/aging_rate.medium.json`、`regions/jp-saitama-saitama/projections/child_population_share.medium.json`、`regions/jp-saitama-saitama/projections/population.medium.json`、`regions/jp-saitama-saitama/projections/working_age_share.medium.json`、`regions/jp-shiga-otsu/projections/aging_rate.medium.json`、`regions/jp-shiga-otsu/projections/child_population_share.medium.json`、`regions/jp-shiga-otsu/projections/population.medium.json`、`regions/jp-shiga-otsu/projections/working_age_share.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/aging_rate.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/child_population_share.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/population.medium.json`、`regions/jp-shizuoka-hamamatsu/projections/working_age_share.medium.json`、`regions/jp-shizuoka-shizuoka/projections/aging_rate.medium.json`、`regions/jp-shizuoka-shizuoka/projections/child_population_share.medium.json`、`regions/jp-shizuoka-shizuoka/projections/population.medium.json`、`regions/jp-shizuoka-shizuoka/projections/working_age_share.medium.json`、`regions/jp-tochigi-utsunomiya/projections/aging_rate.medium.json`、`regions/jp-tochigi-utsunomiya/projections/child_population_share.medium.json`、`regions/jp-tochigi-utsunomiya/projections/population.medium.json`、`regions/jp-tochigi-utsunomiya/projections/working_age_share.medium.json`、`regions/jp-tokyo-koto/projections/aging_rate.medium.json`、`regions/jp-tokyo-koto/projections/child_population_share.medium.json`、`regions/jp-tokyo-koto/projections/population.medium.json`、`regions/jp-tokyo-koto/projections/working_age_share.medium.json`、`regions/jp-tokyo-setagaya/projections/aging_rate.medium.json`、`regions/jp-tokyo-setagaya/projections/child_population_share.medium.json`、`regions/jp-tokyo-setagaya/projections/population.medium.json`、`regions/jp-tokyo-setagaya/projections/working_age_share.medium.json`、`regions/jp-tokyo-shinjuku/projections/aging_rate.medium.json`、`regions/jp-tokyo-shinjuku/projections/child_population_share.medium.json`、`regions/jp-tokyo-shinjuku/projections/population.medium.json`、`regions/jp-tokyo-shinjuku/projections/working_age_share.medium.json`、`regions/jp-wakayama-wakayama/projections/aging_rate.medium.json`、`regions/jp-wakayama-wakayama/projections/child_population_share.medium.json`、`regions/jp-wakayama-wakayama/projections/population.medium.json`、`regions/jp-wakayama-wakayama/projections/working_age_share.medium.json`
- 利用条件メモ：利用条件は全国推計と同じ（PDL1.0）。推計は2050年まで。2055〜2100年はゲームの側で延ばした値（extrapolation）で、社人研の推計ではない。年齢3区分の割合は5歳階級の人口から計算した。

### `un-wpp-2024`

- 機関名：United Nations, Department of Economic and Social Affairs, Population Division（国連経済社会局 人口部）
- 資料名：World Population Prospects 2024（Demographic Indicators、Population by 5-year age groups：Medium variant の CSV）
- URL：https://population.un.org/wpp/
- 取得日：2026-12-26（データファイルに記録された取得日のうち最新）
- ライセンス：Creative Commons Attribution 3.0 IGO（CC BY 3.0 IGO）（http://creativecommons.org/licenses/by/3.0/igo/）
- 規約の確認：要確認（2026-12-26）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：World Population Prospects 2024（国連経済社会局人口部）をもとに加工して作成
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_projections.py`）、APIキー：不要
- 使うデータ：`countries/cn/projections/aging_rate.medium.json`、`countries/cn/projections/population.medium.json`、`countries/cn/projections/total_fertility_rate.medium.json`、`countries/cn/projections/working_age_share.medium.json`、`countries/de/projections/aging_rate.medium.json`、`countries/de/projections/population.medium.json`、`countries/de/projections/total_fertility_rate.medium.json`、`countries/de/projections/working_age_share.medium.json`、`countries/kr/projections/aging_rate.medium.json`、`countries/kr/projections/population.medium.json`、`countries/kr/projections/total_fertility_rate.medium.json`、`countries/kr/projections/working_age_share.medium.json`、`countries/us/projections/aging_rate.medium.json`、`countries/us/projections/population.medium.json`、`countries/us/projections/total_fertility_rate.medium.json`、`countries/us/projections/working_age_share.medium.json`
- 利用条件メモ：WPP 2024 の方法論の報告書（WPP2024_Methodology.pdf）と結果の要約に「made available under a Creative Commons license (CC BY 3.0 IGO)」と書かれている（2026-12-26 確認）。データのダウンロードのページそのものは画面がスクリプトで作られていて本文を読めなかったので needs_review にする。生データ（data/raw/）はリポジトリに置かない。割合は年齢5歳階級別の人口から計算した。

### `jp-stat-population-estimates`

- 機関名：総務省統計局
- 資料名：人口推計 長期時系列データ 我が国の推計人口（大正9年～平成12年）
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200524
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「人口推計 長期時系列データ」（総務省統計局）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_early_years.py`）、APIキー：不要
- 使うデータ：`jp.aging_rate_before_1960`、`jp.population_before_1960`
- 利用条件メモ：1920〜1959年の総人口と65歳以上の割合に使う（P11）。

### `jp-stat-consumer-price-index`

- 機関名：総務省統計局
- 資料名：2025年基準 消費者物価指数 長期時系列データ（持家の帰属家賃を除く総合、全国、年平均）
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200573
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「消費者物価指数 長期時系列データ」（総務省統計局）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_early_years.py`）、APIキー：不要
- 使うデータ：`jp.cpi_before_1960`
- 利用条件メモ：1947〜1960年の物価に使う（P11）。1960年からは世界銀行の系列。

### `jp-jilpt-long-term-labour-statistics`

- 機関名：独立行政法人 労働政策研究・研修機構（JILPT）
- 資料名：早わかり グラフでみる長期労働統計 Ⅳ賃金 図1 賃金（統計表：現金給与総額、きまって支給する給与。もとは厚生労働省「毎月勤労統計調査」）
- URL：https://www.jil.go.jp/kokunai/statistics/timeseries/html/g0401.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：労働政策研究・研修機構 サイトポリシー（無断の複製・転載は禁止）（https://www.jil.go.jp/about/site/policy.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_early_years.py`）、APIキー：不要
- 使うデータ：`jp.monthly_cash_earnings_before_1970`
- 利用条件メモ：サイトの情報・図表は同機構などの著作物で、無断の複製・転載は禁止（2026-12-27 確認）。表のファイル（生データ）はリポジトリに置かない。使うのは厚生労働省の統計の数値（1947〜1970年の年平均の月額）だけで、図表や文章は写さない。

### `jp-stat-family-income-expenditure-survey-history`

- 機関名：総務省統計局
- 資料名：家計調査 過去に作成していた結果表（18-1-a 全都市 昭和21年～37年、18-1 全国 二人以上の世帯 昭和38年～）
- URL：https://www.stat.go.jp/data/kakei/longtime/index.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（総務省統計局「利用規約」）（https://www.stat.go.jp/info/riyou.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「家計調査」（総務省統計局）（https://www.stat.go.jp/data/kakei/longtime/index.html）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_early_years.py`）、APIキー：不要
- 使うデータ：`jp.household_consumption_cities_before_1963`、`jp.household_consumption_nonfarm_before_2000`、`jp.household_size_cities_before_1963`、`jp.household_size_nonfarm_before_2000`
- 利用条件メモ：1947〜1999年の消費支出と世帯人員に使う（P11）。

### `jp-nagano-city-pension-amounts`

- 機関名：長野市
- 資料名：長野市「国民年金」資料（拠出年金額の推移：老齢基礎年金の満額、昭和61年度～）
- URL：https://www.city.nagano.nagano.jp/documents/3703/757937_1.pdf
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：長野市ホームページ「著作権等」（無断の複製・転用は不可。私的使用・引用など著作権法上認められた場合を除く）（https://www.city.nagano.nagano.jp/site_policy.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_institutions.py`）、APIキー：不要
- 使うデータ：`jp.old_age_pension`
- 利用条件メモ：国の資料では1986年度からの老齢基礎年金の満額を1つの表で見つけられなかったので、市の資料の金額（事実）だけを使う。PDF（生データ）はリポジトリに置かない。2015年度以降は厚生労働省の資料でも確かめた。

### `jp-mext-school-system-history`

- 機関名：文部科学省（もとは文部省）
- 資料名：学制百年史（1972年刊行、文部科学省ウェブサイト掲載）
- URL：https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317552.htm
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約）（https://www.mext.go.jp/b_menu/1351168.htm）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「学制百年史」（文部科学省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1943-student-mobilization`、`jp-1944-school-evacuation`、`jp-1947-new-junior-high-school`
- 利用条件メモ：学徒出陣・学童疎開・新制中学校の事実カードに使う（P11）。

### `jp-national-archives-ayumi`

- 機関名：国立公文書館
- 資料名：公文書にみる日本のあゆみ
- URL：https://www.archives.go.jp/ayumi/
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：国立公文書館ウェブサイトの掲載情報（ページに「Copyright © NATIONAL ARCHIVES OF JAPAN. All Rights Reserved.」の表示）（https://www.archives.go.jp/ayumi/）
- 規約の確認：要確認（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1938-national-mobilization-law`、`jp-1946-new-yen`、`jp-1947-local-autonomy-law`
- 利用条件メモ：解説文の二次利用の条件を書いたページを見つけられなかった（2026-12-27）。事実（日付・内容）だけを自分の言葉で書き、文章と画像は使わない。生データ（HTML）はリポジトリに置かない。

### `jp-jacar-weekly-report`

- 機関名：国立公文書館 アジア歴史資料センター（JACAR）
- 資料名：インターネット特別展「写真週報」にみる昭和の世相（年表）
- URL：https://jacar.go.jp/shuhou/nenpyo.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：アジア歴史資料センターのウェブサイトの掲載情報（年表の二次利用の条件の表示なし）（https://www.jacar.go.jp/）
- 規約の確認：要確認（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1937-sino-japanese-war`
- 利用条件メモ：年表の二次利用の条件を書いたページを見つけられなかった（2026-12-27）。出来事の日付（事実）だけを使い、文章と画像は使わない。生データ（HTML）はリポジトリに置かない。

### `jp-ndl-constitution-chronology`

- 機関名：国立国会図書館
- 資料名：電子展示会「日本国憲法の誕生」年表
- URL：https://www.ndl.go.jp/constitution/etc/history01.html
- 取得日：2026-12-27（データファイルに記録された取得日のうち最新）
- ライセンス：国立国会図書館ウェブサイトのコンテンツ利用規約（この電子展示会のコンテンツの転載は申込みが必要）（https://www.ndl.go.jp/constitution/etc/about.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1941-pacific-war`、`jp-1945-end-of-war`
- 利用条件メモ：画像・文書・記事の転載は申込みが必要（2026-12-27 確認）。出来事の日付（事実）だけを使い、文章と画像は使わない。生データ（HTML）はリポジトリに置かない。

### `jp-mic-war-damage`

- 機関名：総務省
- 資料名：一般戦災死没者の追悼：西宮市・豊中市における戦災の状況ほか
- URL：https://www.soumu.go.jp/main_sosiki/daijinkanbou/sensai/situation/state/kinki_11.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-27）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「西宮市における戦災の状況」（総務省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01202-1945-air-raid`、`jp-08201-1945-air-raid`、`jp-13-1945-tokyo-air-raid`、`jp-14130-1945-air-raid`、`jp-23100-1945-air-raid`、`jp-27140-1945-sakai-air-raid`、`jp-27203-1945-toyonaka-air-raids`、`jp-28-1945-hanshin-air-raids`、`jp-30201-1945-wakayama-air-raid`、`jp-43100-1945-air-raid`
- 利用条件メモ：阪神間（P11）と豊中市（P13）の空襲の事実カードに使う。

### `jp-mic-designated-cities`

- 機関名：総務省
- 資料名：指定都市一覧
- URL：https://www.soumu.go.jp/main_sosiki/jichi_gyousei/bunken/shitei_toshi-ichiran.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「指定都市一覧」（総務省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01100-1972-designated-city`、`jp-04100-1989-designated-city`、`jp-11100-2003-designated-city`、`jp-12100-1992-designated-city`、`jp-14100-1956-designated-city`、`jp-14130-1972-designated-city`、`jp-14150-2010-designated-city`、`jp-15100-2007-designated-city`、`jp-22100-2005-designated-city`、`jp-22130-2007-designated-city`、`jp-23100-1956-designated-city`、`jp-26100-1956-designated-city`、`jp-27100-1956-designated-city`、`jp-27140-2006-designated-city`、`jp-28100-1956-designated-city`、`jp-33100-2009-designated-city`、`jp-34100-1980-designated-city`、`jp-40100-1963-designated-city`、`jp-40130-1972-designated-city`、`jp-43100-2012-designated-city`
- 利用条件メモ：事実カードに使う。

### `jp-stat-municipal-changes`

- 機関名：総務省統計局
- 資料名：統計に用いる標準地域コード 廃置分合等情報
- URL：https://www.e-stat.go.jp/municipalities/cities/absorption-separation-of-municipalities
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：e-Stat「廃置分合等情報」をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27321-1977-toyono-town-founded`
- 利用条件メモ：事実カードに使う。

### `jp-hyogo-municipal-indicators`

- 機関名：兵庫県
- 資料名：市区町別主要統計指標（推移編）「1 人口・世帯」（1-2jinkousetai.xlsx）
- URL：https://web.pref.hyogo.lg.jp/kk11/20260401cityou.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（Creative Commons Attribution 4.0 International）（兵庫県オープンデータカタログ。掲載ページの表示は CC BY 2.1 JP）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：兵庫県「市区町別主要統計指標（推移編）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_hanshin_cities.py`）、APIキー：不要
- 使うデータ：`jp-28202.households`、`jp-28202.population`、`jp-28206.households`、`jp-28206.population`、`jp-28207.households`、`jp-28207.population`、`jp-28217.households`、`jp-28217.population`、`jp-28219.households`、`jp-28219.population`、`jp-28301.households`、`jp-28301.population`
- 利用条件メモ：兵庫県オープンデータカタログに CC BY 4.0 として載っている。利用規約（kiyaku_opendata.pdf）の決めた形でクレジットを出す。

### `jp-hyogo-population-estimates`

- 機関名：兵庫県
- 資料名：兵庫県推計人口 時系列データ（2010年10月〜、jinkou-jikeiretu.xlsx）
- URL：https://web.pref.hyogo.lg.jp/kk11/jinkou-tochitoukei/suikeijinnkou.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 2.1 JP（Creative Commons 表示 2.1 日本）（https://creativecommons.org/licenses/by/2.1/jp/）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：兵庫県「兵庫県推計人口」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_hanshin_cities.py`）、APIキー：不要
- 使うデータ：`jp-28100.households`、`jp-28100.population`、`jp-28202.households`、`jp-28202.population`、`jp-28204.households`、`jp-28204.population`、`jp-28206.households`、`jp-28206.population`、`jp-28207.households`、`jp-28207.population`、`jp-28217.households`、`jp-28217.population`、`jp-28219.households`、`jp-28219.population`、`jp-28301.households`、`jp-28301.population`
- 利用条件メモ：掲載ページに CC BY 2.1 JP の表示がある。国勢調査のたびに、間の年の値が補正される（2025年の国勢調査の確定値で補正した版を使う）。

### `jp-hyogo-website`

- 機関名：兵庫県
- 資料名：兵庫県ホームページ（阪神・淡路大震災の市町被害数値（平成18年5月19日消防庁確定））
- URL：https://web.pref.hyogo.lg.jp/kk42/pa20_000000006.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：兵庫県ホームページ「リンク・著作権・免責事項」（無断の複製・転用は不可。引用など著作権法上認められた場合を除く）（https://web.pref.hyogo.lg.jp/about_link.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_municipal_housing.py`）、APIキー：不要
- 使うデータ：`jp-28214-2003-familyland-closed`、`jp-28219-1995-earthquake-damage`、`jp-28219.earthquake_houses_destroyed`、`jp-28219.earthquake_houses_half_destroyed`、`jp-28301-1995-earthquake-damage`、`jp-28301.earthquake_houses_destroyed`、`jp-28301.earthquake_houses_half_destroyed`
- 利用条件メモ：三田市・猪名川町の被害の数（事実）だけを使い、表や文章は写さない。生データはリポジトリに置かない。
- 備考：事実カード（scripts/build_event_cards.py）でも使う。

### `jp-nishinomiya-statistical-book`

- 機関名：兵庫県西宮市
- 資料名：西宮市統計書（令和7年版）第2章 人口（R07-02-jinkou.xlsx）
- URL：https://www.nishi.or.jp/shisei/tokei/tokeikankobutsu/tokeisho.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 2.1 JP（Creative Commons 表示 2.1 日本）（https://creativecommons.org/licenses/by/2.1/jp/）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「西宮市統計書（令和7年版）」（西宮市）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_hanshin_cities.py`）、APIキー：不要
- 使うデータ：`jp-28204-1925-nishinomiya-city-founded`、`jp-28204.households`、`jp-28204.population`
- 利用条件メモ：統計書のページに CC BY 2.1 JP の表示がある。西宮市のデータを使っていることと、ページへのリンクを示す。

### `jp-osaka-city-census-trend`

- 機関名：大阪府大阪市
- 資料名：大阪市の国勢調査結果及び人口調査結果の推移（令和7年国勢調査 確報の統計表）
- URL：https://www.city.osaka.lg.jp/hodoshiryo/cmsfiles/contents/0000683/683542/02_R7kokusei-kakuhou-toukeihyou2.pdf
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：大阪市ホームページ「著作権・免責」の利用ルール（複製・公衆送信・翻案・商用利用が可能。出典の記載が必要）（https://www.city.osaka.lg.jp/main/site_policy/0000000124.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「大阪市の国勢調査結果及び人口調査結果の推移」（大阪市）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_osaka_cities.py`）、APIキー：不要
- 使うデータ：`jp-27100-1965-population-peak`、`jp-27100.households`、`jp-27100.population`
- 利用条件メモ：利用ルールに、数値データや簡単な表は著作権の対象ではなく自由に利用できるとも書かれている。

### `jp-toyonaka-statistical-book`

- 機関名：大阪府豊中市
- 資料名：豊中市統計書（令和7年版）第2章 人口（R7-02.xlsx）
- URL：https://www.city.toyonaka.osaka.jp/joho/toukei_joho/toukeisho/tokei/index.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（Creative Commons 表示 4.0 国際）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「豊中市統計書」（豊中市）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_osaka_cities.py`）、APIキー：不要
- 使うデータ：`jp-27203-1936-toyonaka-city-founded`、`jp-27203.households`、`jp-27203.population`
- 利用条件メモ：オープンデータのカタログ（BODIK、データセット「豊中市統計書」）に CC BY 4.0 と書かれ、このページを指している。市のホームページ全体の著作権の案内は無断転用を認めていないので、統計書だけを使う。

### `jp-settsu-statistical-book`

- 機関名：大阪府摂津市
- 資料名：摂津市統計要覧 第3章 国勢調査（7kokuseityousa.xls）
- URL：https://www.city.settsu.osaka.jp/soshiki/soumubu/soumuka/toukeiyouran/h00_11/30521.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：CC BY 4.0（Creative Commons 表示 4.0 国際）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「摂津市統計要覧」（摂津市）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_osaka_cities.py`）、APIキー：不要
- 使うデータ：`jp-27224.households`、`jp-27224.population`
- 利用条件メモ：オープンデータのカタログ（BODIK、データセット「国勢調査」）に CC BY 4.0 と書かれ、このページを指している。市のホームページ全体の著作権の案内は無断転用を認めていないので、国勢調査の章だけを使う。

### `jp-mic-local-autonomy-history`

- 機関名：総務省
- 資料名：地方自治制度の歴史
- URL：https://www.soumu.go.jp/main_sosiki/jichi_gyousei/bunken/history.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「地方自治制度の歴史」（総務省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1947-local-autonomy-law`
- 利用条件メモ：地方自治法の事実カードに使う（P12）。

### `jp-mic-municipal-finance`

- 機関名：総務省
- 資料名：市町村別決算状況調（都市別 概況、平成14年度〜令和6年度。町村別 概況、平成15年度〜令和6年度）
- URL：https://www.soumu.go.jp/iken/kessan_jokyo_2.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（総務省ホームページ「著作権について」）（https://www.soumu.go.jp/menu_kyotsuu/policy/tyosaku.html）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「市町村別決算状況調」（総務省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_municipal_finance.py`）、APIキー：不要
- 使うデータ：`jp-01100.ordinary_account_expenditure`、`jp-01100.ordinary_account_revenue`、`jp-01202.ordinary_account_expenditure`、`jp-01202.ordinary_account_revenue`、`jp-01204.ordinary_account_expenditure`、`jp-01204.ordinary_account_revenue`、`jp-04100.ordinary_account_expenditure`、`jp-04100.ordinary_account_revenue`、`jp-08201.ordinary_account_expenditure`、`jp-08201.ordinary_account_revenue`、`jp-09201.ordinary_account_expenditure`、`jp-09201.ordinary_account_revenue`、`jp-10201.ordinary_account_expenditure`、`jp-10201.ordinary_account_revenue`、`jp-11100.ordinary_account_expenditure`、`jp-11100.ordinary_account_revenue`、`jp-12100.ordinary_account_expenditure`、`jp-12100.ordinary_account_revenue`、`jp-13104.ordinary_account_expenditure`、`jp-13104.ordinary_account_revenue`、`jp-13108.ordinary_account_expenditure`、`jp-13108.ordinary_account_revenue`、`jp-13112.ordinary_account_expenditure`、`jp-13112.ordinary_account_revenue`、`jp-14100.ordinary_account_expenditure`、`jp-14100.ordinary_account_revenue`、`jp-14130.ordinary_account_expenditure`、`jp-14130.ordinary_account_revenue`、`jp-14150.ordinary_account_expenditure`、`jp-14150.ordinary_account_revenue`、`jp-15100.ordinary_account_expenditure`、`jp-15100.ordinary_account_revenue`、`jp-22100.ordinary_account_expenditure`、`jp-22100.ordinary_account_revenue`、`jp-22130.ordinary_account_expenditure`、`jp-22130.ordinary_account_revenue`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-25201.ordinary_account_expenditure`、`jp-25201.ordinary_account_revenue`、`jp-26100.ordinary_account_expenditure`、`jp-26100.ordinary_account_revenue`、`jp-26204.ordinary_account_expenditure`、`jp-26204.ordinary_account_revenue`、`jp-26206.ordinary_account_expenditure`、`jp-26206.ordinary_account_revenue`、`jp-26207.ordinary_account_expenditure`、`jp-26207.ordinary_account_revenue`、`jp-26208.ordinary_account_expenditure`、`jp-26208.ordinary_account_revenue`、`jp-26209.ordinary_account_expenditure`、`jp-26209.ordinary_account_revenue`、`jp-26210.ordinary_account_expenditure`、`jp-26210.ordinary_account_revenue`、`jp-26211.ordinary_account_expenditure`、`jp-26211.ordinary_account_revenue`、`jp-27100.ordinary_account_expenditure`、`jp-27100.ordinary_account_revenue`、`jp-27140.ordinary_account_expenditure`、`jp-27140.ordinary_account_revenue`、`jp-27203.ordinary_account_expenditure`、`jp-27203.ordinary_account_revenue`、`jp-27204.ordinary_account_expenditure`、`jp-27204.ordinary_account_revenue`、`jp-27205.ordinary_account_expenditure`、`jp-27205.ordinary_account_revenue`、`jp-27207.ordinary_account_expenditure`、`jp-27207.ordinary_account_revenue`、`jp-27211.ordinary_account_expenditure`、`jp-27211.ordinary_account_revenue`、`jp-27220.ordinary_account_expenditure`、`jp-27220.ordinary_account_revenue`、`jp-27224.ordinary_account_expenditure`、`jp-27224.ordinary_account_revenue`、`jp-27301.ordinary_account_expenditure`、`jp-27301.ordinary_account_revenue`、`jp-27321.ordinary_account_expenditure`、`jp-27321.ordinary_account_revenue`、`jp-27322.ordinary_account_expenditure`、`jp-27322.ordinary_account_revenue`、`jp-28100.ordinary_account_expenditure`、`jp-28100.ordinary_account_revenue`、`jp-28202.ordinary_account_expenditure`、`jp-28202.ordinary_account_revenue`、`jp-28204.ordinary_account_expenditure`、`jp-28204.ordinary_account_revenue`、`jp-28206.ordinary_account_expenditure`、`jp-28206.ordinary_account_revenue`、`jp-28207.ordinary_account_expenditure`、`jp-28207.ordinary_account_revenue`、`jp-28217.ordinary_account_expenditure`、`jp-28217.ordinary_account_revenue`、`jp-28219.ordinary_account_expenditure`、`jp-28219.ordinary_account_revenue`、`jp-28301.ordinary_account_expenditure`、`jp-28301.ordinary_account_revenue`、`jp-29201.ordinary_account_expenditure`、`jp-29201.ordinary_account_revenue`、`jp-30201.ordinary_account_expenditure`、`jp-30201.ordinary_account_revenue`、`jp-33100.ordinary_account_expenditure`、`jp-33100.ordinary_account_revenue`、`jp-34100.ordinary_account_expenditure`、`jp-34100.ordinary_account_revenue`、`jp-40100.ordinary_account_expenditure`、`jp-40100.ordinary_account_revenue`、`jp-40130.ordinary_account_expenditure`、`jp-40130.ordinary_account_revenue`、`jp-40203.ordinary_account_expenditure`、`jp-40203.ordinary_account_revenue`、`jp-43100.ordinary_account_expenditure`、`jp-43100.ordinary_account_revenue`、`jp-43216.ordinary_account_expenditure`、`jp-43216.ordinary_account_revenue`、`jp-43403.ordinary_account_expenditure`、`jp-43403.ordinary_account_revenue`、`jp-43404.ordinary_account_expenditure`、`jp-43404.ordinary_account_revenue`、`jp-47201.ordinary_account_expenditure`、`jp-47201.ordinary_account_revenue`、`jp-47211.ordinary_account_expenditure`、`jp-47211.ordinary_account_revenue`
- 利用条件メモ：総務省ホームページの利用条件はほかの総務省の資料と同じ。

### `jp-mic-local-finance-survey`

- 機関名：総務省
- 資料名：地方財政状況調査 市町村分 調査表「決算収支の状況」（平成元年度〜平成14年度の決算）
- URL：https://www.e-stat.go.jp/stat-search/files?toukei=00200251&tstat=000001077755
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：政府統計の総合窓口（e-Stat）利用規約（政府標準利用規約（第2.0版）に準拠、CC BY 4.0 と互換）（https://www.e-stat.go.jp/terms-of-use）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「地方財政状況調査」（総務省）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_municipal_finance.py`）、APIキー：不要
- 使うデータ：`jp-01100.ordinary_account_expenditure`、`jp-01100.ordinary_account_revenue`、`jp-01202.ordinary_account_expenditure`、`jp-01202.ordinary_account_revenue`、`jp-01204.ordinary_account_expenditure`、`jp-01204.ordinary_account_revenue`、`jp-04100.ordinary_account_expenditure`、`jp-04100.ordinary_account_revenue`、`jp-08201.ordinary_account_expenditure`、`jp-08201.ordinary_account_revenue`、`jp-09201.ordinary_account_expenditure`、`jp-09201.ordinary_account_revenue`、`jp-10201.ordinary_account_expenditure`、`jp-10201.ordinary_account_revenue`、`jp-11100.ordinary_account_expenditure`、`jp-11100.ordinary_account_revenue`、`jp-12100.ordinary_account_expenditure`、`jp-12100.ordinary_account_revenue`、`jp-13104.ordinary_account_expenditure`、`jp-13104.ordinary_account_revenue`、`jp-13108.ordinary_account_expenditure`、`jp-13108.ordinary_account_revenue`、`jp-13112.ordinary_account_expenditure`、`jp-13112.ordinary_account_revenue`、`jp-14100.ordinary_account_expenditure`、`jp-14100.ordinary_account_revenue`、`jp-14130.ordinary_account_expenditure`、`jp-14130.ordinary_account_revenue`、`jp-14150.ordinary_account_expenditure`、`jp-14150.ordinary_account_revenue`、`jp-15100.ordinary_account_expenditure`、`jp-15100.ordinary_account_revenue`、`jp-22100.ordinary_account_expenditure`、`jp-22100.ordinary_account_revenue`、`jp-22130.ordinary_account_expenditure`、`jp-22130.ordinary_account_revenue`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-25201.ordinary_account_expenditure`、`jp-25201.ordinary_account_revenue`、`jp-26100.ordinary_account_expenditure`、`jp-26100.ordinary_account_revenue`、`jp-26204.ordinary_account_expenditure`、`jp-26204.ordinary_account_revenue`、`jp-26206.ordinary_account_expenditure`、`jp-26206.ordinary_account_revenue`、`jp-26207.ordinary_account_expenditure`、`jp-26207.ordinary_account_revenue`、`jp-26208.ordinary_account_expenditure`、`jp-26208.ordinary_account_revenue`、`jp-26209.ordinary_account_expenditure`、`jp-26209.ordinary_account_revenue`、`jp-26210.ordinary_account_expenditure`、`jp-26210.ordinary_account_revenue`、`jp-26211.ordinary_account_expenditure`、`jp-26211.ordinary_account_revenue`、`jp-27100.ordinary_account_expenditure`、`jp-27100.ordinary_account_revenue`、`jp-27140.ordinary_account_expenditure`、`jp-27140.ordinary_account_revenue`、`jp-27203.ordinary_account_expenditure`、`jp-27203.ordinary_account_revenue`、`jp-27204.ordinary_account_expenditure`、`jp-27204.ordinary_account_revenue`、`jp-27205.ordinary_account_expenditure`、`jp-27205.ordinary_account_revenue`、`jp-27207.ordinary_account_expenditure`、`jp-27207.ordinary_account_revenue`、`jp-27211.ordinary_account_expenditure`、`jp-27211.ordinary_account_revenue`、`jp-27220.ordinary_account_expenditure`、`jp-27220.ordinary_account_revenue`、`jp-27224.ordinary_account_expenditure`、`jp-27224.ordinary_account_revenue`、`jp-27301.ordinary_account_expenditure`、`jp-27301.ordinary_account_revenue`、`jp-27321.ordinary_account_expenditure`、`jp-27321.ordinary_account_revenue`、`jp-27322.ordinary_account_expenditure`、`jp-27322.ordinary_account_revenue`、`jp-28100.ordinary_account_expenditure`、`jp-28100.ordinary_account_revenue`、`jp-28202.ordinary_account_expenditure`、`jp-28202.ordinary_account_revenue`、`jp-28204.ordinary_account_expenditure`、`jp-28204.ordinary_account_revenue`、`jp-28206.ordinary_account_expenditure`、`jp-28206.ordinary_account_revenue`、`jp-28207.ordinary_account_expenditure`、`jp-28207.ordinary_account_revenue`、`jp-28217.ordinary_account_expenditure`、`jp-28217.ordinary_account_revenue`、`jp-28219.ordinary_account_expenditure`、`jp-28219.ordinary_account_revenue`、`jp-28301.ordinary_account_expenditure`、`jp-28301.ordinary_account_revenue`、`jp-29201.ordinary_account_expenditure`、`jp-29201.ordinary_account_revenue`、`jp-30201.ordinary_account_expenditure`、`jp-30201.ordinary_account_revenue`、`jp-33100.ordinary_account_expenditure`、`jp-33100.ordinary_account_revenue`、`jp-34100.ordinary_account_expenditure`、`jp-34100.ordinary_account_revenue`、`jp-40100.ordinary_account_expenditure`、`jp-40100.ordinary_account_revenue`、`jp-40130.ordinary_account_expenditure`、`jp-40130.ordinary_account_revenue`、`jp-40203.ordinary_account_expenditure`、`jp-40203.ordinary_account_revenue`、`jp-43100.ordinary_account_expenditure`、`jp-43100.ordinary_account_revenue`、`jp-43216.ordinary_account_expenditure`、`jp-43216.ordinary_account_revenue`、`jp-43403.ordinary_account_expenditure`、`jp-43403.ordinary_account_revenue`、`jp-43404.ordinary_account_expenditure`、`jp-43404.ordinary_account_revenue`、`jp-47201.ordinary_account_expenditure`、`jp-47201.ordinary_account_revenue`、`jp-47211.ordinary_account_expenditure`、`jp-47211.ordinary_account_revenue`
- 利用条件メモ：ファイルは e-Stat から取得する。e-Stat の利用規約は国勢調査などと同じ。
- 備考：1つの年度のファイルに、その年度と前の年度の2年分の行がある（平成元年度の表に昭和63年度の値）。

### `jp-amagasaki-website`

- 機関名：兵庫県尼崎市
- 資料名：尼崎市公式ホームページ（尼崎の歴史、市制110周年記念 基本方針）
- URL：https://www.city.amagasaki.hyogo.jp/shisei/sogo_annai/history/index.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：尼崎市ホームページの掲載情報（ページに「All Rights Reserved」の表示。二次利用の条件は未確認）（https://www.city.amagasaki.hyogo.jp/siteinfo/index.html）
- 規約の確認：要確認（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28202-1916-amagasaki-city-founded`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nishinomiya-website`

- 機関名：兵庫県西宮市
- 資料名：西宮市ホームページ（文教住宅都市宣言、さくらFM 西宮徹底解剖、西宮の昔の写真）
- URL：https://www.nishi.or.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：西宮市ホームページ「サイトポリシー」（無断の複製・転用は不可。引用など著作権法上認められた場合を除く）（https://www.nishi.or.jp/aboutweb/sitepolicy.html）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28204-1925-nishinomiya-city-founded`、`jp-28204-1963-education-residential-city`、`jp-28204-1986-nishinomiya-najio-station`、`jp-28204-2019-factories-closed`、`jp-28214-1981-fukuchiyama-line-double-track`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-ashiya-website`

- 機関名：兵庫県芦屋市
- 資料名：芦屋市ホームページ（芦屋市の歴史と略年表、芦屋市のあゆみ）
- URL：https://www.city.ashiya.lg.jp/kouhou/ayumi.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：芦屋市ホームページの利用条件（商用の複製と、許可のない改変は不可）（https://www.city.ashiya.lg.jp/）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28206-1940-ashiya-city-founded`、`jp-28206-1951-international-residential-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。統計書の数値は使わない。

### `jp-itami-website`

- 機関名：兵庫県伊丹市
- 資料名：伊丹市ホームページ（歴史）
- URL：https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：伊丹市ホームページの掲載情報（ページに「All Rights Reserved」の表示。二次利用の条件は未確認）（https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html）
- 規約の確認：要確認（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28207-1940-itami-city-founded`、`jp-28207-1964-airport-jets`、`jp-28207-1968-hankyu-itami-elevated`、`jp-28207-1981-fukuchiyama-line-double-track`、`jp-28214-1981-fukuchiyama-line-double-track`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kawanishi-website`

- 機関名：兵庫県川西市
- 資料名：川西市ホームページ・川西市制70周年記念誌（川西市のあゆみ）
- URL：https://www2.city.kawanishi.hyogo.jp/kinenshi70th/timeline/1954.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：川西市「サイトポリシー」（許可のない二次利用は不可）（https://www.city.kawanishi.hyogo.jp/policy/site_policy.html）
- 規約の確認：確認済み（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28217-1954-kawanishi-city-founded`、`jp-28217-1970-population-boom`、`jp-28217-2005-leather-industry-ends`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。統計要覧の数値は使わない。

### `jp-kobe-statistical-book`

- 機関名：兵庫県神戸市
- 資料名：神戸市統計書（2 土地・人口）
- URL：https://www.city.kobe.lg.jp/a47946/shise/toke/toukei/toukeisho/index.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：神戸市ウェブサイト利用規約（政府標準利用規約 第2.0版に準拠、CC BY 4.0 と互換）（https://www.city.kobe.lg.jp/a57337/homepage/rule.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「神戸市統計書」（神戸市）を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_kobe_kyoto.py`）、APIキー：不要
- 使うデータ：`jp-28100.households`、`jp-28100.population`、`jp-28100.population_before_1950`
- 備考：人口・世帯数の長い期間の表（表2-10）を使う。

### `jp-kyoto-population-estimates`

- 機関名：京都府京都市
- 資料名：京都市統計ポータル 推計人口 長期時系列データ
- URL：https://www2.city.kyoto.lg.jp/sogo/toukei/Rikatsuyou/Opendata/
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：京都市統計ポータル「推計人口 長期時系列データ」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_kobe_kyoto.py`）、APIキー：不要
- 使うデータ：`jp-26100.households`、`jp-26100.population`、`jp-26100.population_before_1950`
- 利用条件メモ：サイトの各ページの下に、統計データは特に注釈があるものを除き CC BY 4.0 で提供すると書かれている。

### `jp-kobe-website`

- 機関名：兵庫県神戸市
- 資料名：神戸市ホームページ（神戸港の歴史・神戸の戦災・長田区の歴史・神戸空港）
- URL：https://www.city.kobe.lg.jp/
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：神戸市ウェブサイト利用規約（政府標準利用規約 第2.0版に準拠、CC BY 4.0 と互換）（https://www.city.kobe.lg.jp/a57337/homepage/rule.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：神戸市ホームページをもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28100-1889-kobe-city-founded`、`jp-28100-1945-kobe-air-raid`、`jp-28100-1981-portopia`、`jp-28100-2006-kobe-airport`
- 利用条件メモ：事実カードに使う。

### `jp-kobe-transport-website`

- 機関名：神戸市交通局
- 資料名：神戸市交通局ホームページ（交通局の沿革）
- URL：https://kotsu.city.kobe.lg.jp/company/overview/enkaku/
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：神戸市交通局ホームページの掲載情報（このサイトには利用規約のページが見当たらない）（https://kotsu.city.kobe.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28100-1971-tram-abolished`、`jp-28100-1977-subway-seishin`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kyoto-website`

- 機関名：京都府京都市
- 資料名：京都市ホームページ（京都市のあゆみ・京都の歴史年表・交通局のあゆみ・新景観政策・右京区）
- URL：https://www.city.kyoto.lg.jp/sogo/page/0000015599.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都市「著作権・リンク等」（無断での複製・転用は不可）（https://www.city.kyoto.lg.jp/main/site_policy/0000000005.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26100-1889-kyoto-city-founded`、`jp-26100-1931-city-expansion`、`jp-26100-1945-umamachi-air-raid`、`jp-26100-1971-kyo-yuzen-peak`、`jp-26100-1978-tram-abolished`、`jp-26100-1981-subway-karasuma`、`jp-26100-1994-world-heritage`、`jp-26100-1997-climate-conference`、`jp-26100-2005-keihoku-merger`、`jp-26100-2007-landscape-policy`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-uji-website`

- 機関名：京都府宇治市
- 資料名：宇治市ホームページ（宇治市の歴史）
- URL：https://www.city.uji.kyoto.jp/soshiki/3/4965.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府宇治市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可）（https://www.city.uji.kyoto.jp/site/userguide/17036.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26204-1951-uji-city-founded`、`jp-26204-1953-flood`、`jp-26204-1964-amagase-dam`、`jp-26204-1994-world-heritage`、`jp-26204-2005-venture-factory`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kameoka-website`

- 機関名：京都府亀岡市
- 資料名：亀岡市例規集・亀岡市文化資料館ホームページ
- URL：https://www.city.kameoka.kyoto.jp/reiki_int/reiki_honbun/k108RG00000001.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府亀岡市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.kameoka.kyoto.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26206-1955-kameoka-city-founded`、`jp-26206-1959-shino-merger`、`jp-26206-2010-sagano-line`、`jp-26206-2021-plastic-bag-ban`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-joyo-website`

- 機関名：京都府城陽市
- 資料名：城陽市ホームページ（城陽市の概要）
- URL：https://www.city.joyo.kyoto.jp/cmsfiles/contents/0000006/6957/Chapter_1.pdf
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：京都府城陽市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.joyo.kyoto.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26207-1951-joyo-town`、`jp-26207-1972-joyo-city-founded`、`jp-26207-1985-population`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-muko-website`

- 機関名：京都府向日市
- 資料名：向日市ホームページ（向日市の歴史）
- URL：https://www.city.muko.kyoto.jp/site/rekishi/1303.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府向日市ホームページ「サイト利用案内」（無断での複製・転載は不可）（https://www.city.muko.kyoto.jp/soshiki/1/1320.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26208-1950-keirin`、`jp-26208-1955-nagaoka-palace`、`jp-26208-1967-mukodai`、`jp-26208-1972-muko-city-founded`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nagaokakyo-website`

- 機関名：京都府長岡京市
- 資料名：長岡京市ホームページ（長岡京市の概要）
- URL：https://www.city.nagaokakyo.lg.jp/0000001986.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府長岡京市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.nagaokakyo.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26209-1954-excavation`、`jp-26209-1959-factories-arrive`、`jp-26209-1961-merger-dispute`、`jp-26209-1972-nagaokakyo-city-founded`、`jp-26209-2013-nishiyama-tennozan`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-yawata-website`

- 機関名：京都府八幡市
- 資料名：八幡市ホームページ（八幡市のあゆみ・男山団地）
- URL：https://www.city.yawata.kyoto.jp/0000003903.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：京都府八幡市ホームページ「著作権・リンク等」（無断での複製・転載は不可）（https://www.city.yawata.kyoto.jp/site_policy/0000000033.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26210-1972-otokoyama-danchi`、`jp-26210-1977-yawata-city-founded`、`jp-26210-1988-sewaritei`、`jp-26210-1999-iwata-industrial-park`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kyotanabe-website`

- 機関名：京都府京田辺市
- 資料名：京田辺市ホームページ（京田辺市の誕生）
- URL：https://www.city.kyotanabe.lg.jp/0000015948.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府京田辺市ホームページ「サイトポリシー」（無断での複製・転載は不可）（https://www.city.kyotanabe.lg.jp/site_policy/0000000003.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26211-1951-tanabe-town`、`jp-26211-1986-doshisha`、`jp-26211-1997-kyotanabe-city-founded`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-otsu-website`

- 機関名：滋賀県大津市
- 資料名：大津市ホームページ（市域の変遷）
- URL：https://www.city.otsu.lg.jp/soshiki/005/1202/g/otsucity/1390612173798.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：滋賀県大津市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.otsu.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-25201-1898-otsu-city-founded`、`jp-25201-1927-toyo-rayon`、`jp-25201-1955-textiles-to-appliances`、`jp-25201-1967-seta-katata-merger`、`jp-25201-2006-shiga-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nara-website`

- 機関名：奈良県奈良市
- 資料名：奈良市ホームページ（奈良市の沿革）
- URL：https://www.city.nara.lg.jp/uploaded/attachment/150982.pdf
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：奈良県奈良市ホームページ「リンク・免責事項」（無断での複製・転載は不可）（https://www.city.nara.lg.jp/site/userguide/8771.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-29201-1898-nara-city-founded`、`jp-29201-1950-cultural-tourism-city`、`jp-29201-1998-world-heritage`、`jp-29201-2005-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-wakayama-website`

- 機関名：和歌山県和歌山市
- 資料名：和歌山市ホームページ（和歌山市について）
- URL：https://www.city.wakayama.wakayama.jp/shisei/wakayama/index.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：和歌山県和歌山市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.wakayama.wakayama.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-30201-1889-wakayama-city-founded`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kumamoto-website`

- 機関名：熊本県熊本市
- 資料名：熊本市ホームページ（熊本市の市勢あらましと市域変遷）
- URL：https://www.city.kumamoto.jp/kiji00361083/3_61083_up_2nj4kr2p.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：熊本県熊本市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.kumamoto.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43100-1889-kumamoto-city-founded`、`jp-43100-1949-aircraft-factory-to-farm-machines`、`jp-43100-1953-flood`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-ozu-town-kumamoto-website`

- 機関名：熊本県大津町
- 資料名：大津町ホームページ（大津町のあゆみ）
- URL：https://www.town.ozu.kumamoto.jp/page/2092.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：熊本県大津町ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.town.ozu.kumamoto.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43403-1956-ozu-town-founded`、`jp-43403-1976-honda-kumamoto`、`jp-43403-1980-flood`、`jp-43403-1988-chukaku-industrial-park`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kikuyo-website`

- 機関名：熊本県菊陽町
- 資料名：菊陽町ホームページ（菊陽町の概要・半導体企業の進出による変化）
- URL：https://www.town.kikuyo.lg.jp/kiji003757/index.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：熊本県菊陽町ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.town.kikuyo.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43404-1955-kikuyo-village-founded`、`jp-43404-2024-jasm-fab-opened`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-koshi-website`

- 機関名：熊本県合志市
- 資料名：合志市ホームページ（合志市の概要）
- URL：https://www.city.koshi.lg.jp/kiji0039632/3_9632_9_44_3662_11921_up_NXX0LYDE.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：熊本県合志市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.koshi.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43216-1971-city-planning`、`jp-43216-2006-koshi-city-founded`、`jp-43216-2016-earthquake`、`jp-43216-2023-sony-chip-plant`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-mito-website`

- 機関名：茨城県水戸市
- 資料名：水戸市ホームページ（水戸市の誕生・市町村合併の変遷）
- URL：https://www.city.mito.lg.jp/site/education/3912.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：茨城県水戸市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可）（https://www.city.mito.lg.jp/page/18265.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-08201-1889-mito-city-founded`、`jp-08201-2005-uchihara-merger`、`jp-08201-2020-core-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-utsunomiya-website`

- 機関名：栃木県宇都宮市
- 資料名：宇都宮市ホームページ（宇都宮の歩み）
- URL：https://www.city.utsunomiya.lg.jp/shisei/gaiyo/aramashi/1007463.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：栃木県宇都宮市ホームページ「著作権・免責事項」（無断での複製・転載は不可）（https://www.city.utsunomiya.lg.jp/about/1010747.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-09201-1896-utsunomiya-city-founded`、`jp-09201-1945-utsunomiya-air-raid`、`jp-09201-1960-industrial-parks`、`jp-09201-1984-technopolis`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-maebashi-website`

- 機関名：群馬県前橋市
- 資料名：前橋市ホームページ（前橋市の歴史）
- URL：https://www.city.maebashi.gunma.jp/soshiki/seisaku/kohobrand/gyomu/3/2/3777.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：群馬県前橋市ホームページ「ホームページについて」（無断での複製・転載は不可）（https://www.city.maebashi.gunma.jp/site/14135.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-10201-1892-maebashi-city-founded`、`jp-10201-1945-maebashi-air-raid`、`jp-10201-1960-factory-attraction`、`jp-10201-2004-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-saitama-city-website`

- 機関名：埼玉県さいたま市
- 資料名：さいたま市ホームページ（市の歴史）
- URL：https://www.city.saitama.lg.jp/006/012/001/007/p015749.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：埼玉県さいたま市ホームページ「当サイトについて」（無断での複製・転載は不可）（https://www.city.saitama.lg.jp/006/014/007/p032557.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-11100-2001-saitama-city-founded`、`jp-11100-2003-designated-city`、`jp-11100-2005-iwatsuki`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-chiba-website`

- 機関名：千葉県千葉市
- 資料名：千葉市ホームページ（千葉市の年表）
- URL：https://www.city.chiba.jp/sogoseisaku/shichokoshitsu/kohokocho/t_s_history.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：千葉県千葉市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可）（https://www.city.chiba.jp/front/link_copyright.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-12100-1921-chiba-city-founded`、`jp-12100-1945-chiba-air-raid`、`jp-12100-1953-kawasaki-steel-chiba`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-shinjuku-website`

- 機関名：東京都新宿区
- 資料名：新宿区ホームページ（新宿区について）
- URL：https://www.city.shinjuku.lg.jp/kanko/file02_00002.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：東京都新宿区ホームページ「本ホームページについて」（無断での複製・転載は不可）（https://www.city.shinjuku.lg.jp/kusei/about.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-13104-1947-shinjuku-ward-founded`、`jp-13104-1977-printing-and-dyeing`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-koto-website`

- 機関名：東京都江東区
- 資料名：江東区ホームページ（江東区のおいたち）
- URL：https://www.city.koto.lg.jp/011501/kuse/profile/shokai/5362.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：東京都江東区ホームページ「著作権・リンクについて」（無断での複製・転載は不可）（https://www.city.koto.lg.jp/011501/8787.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-13108-1945-air-raid`、`jp-13108-1947-koto-ward-founded`、`jp-13108-1971-garbage-war`、`jp-13108-2002-toyosu-shipyard-closed`、`jp-13108-2018-toyosu-market`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-setagaya-website`

- 機関名：東京都世田谷区
- 資料名：世田谷区ホームページ（市街地形成の沿革）
- URL：https://www.city.setagaya.lg.jp/documents/5619/251108-8-4_1.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：東京都世田谷区ホームページ「著作権・リンク・免責事項」（無断での複製・転載は不可）（https://www.city.setagaya.lg.jp/02002/7723.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-13112-1932-setagaya-ward-founded`、`jp-13112-1936-setagaya-present-area`、`jp-13112-1969-tamaden`、`jp-13112-1969-tamagawa-takashimaya`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-yokohama-website`

- 機関名：神奈川県横浜市
- 資料名：横浜市ホームページ（横浜市のあゆみ 略年表）
- URL：https://www.city.yokohama.lg.jp/city-info/yokohamashi/gaiyo/ayumi/chronological-table.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：神奈川県横浜市ホームページ「サイトポリシー」（無断での複製・転載は不可）（https://www.city.yokohama.lg.jp/aboutweb/sitepolicy.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-14100-1889-yokohama-city-founded`、`jp-14100-1945-yokohama-air-raid`、`jp-14100-1972-subway-opened`、`jp-14100-1983-minato-mirai`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kawasaki-website`

- 機関名：神奈川県川崎市
- 資料名：川崎市ホームページ（川崎市の歩み・川崎区のあゆみ）
- URL：https://www.city.kawasaki.jp/170/cmsfiles/contents/0000179/179981/history/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：神奈川県川崎市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.kawasaki.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-14130-1924-kawasaki-city-founded`、`jp-14130-1972-designated-city`、`jp-14130-1972-pollution-ordinance`、`jp-14130-2023-jfe-blast-furnace`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-sagamihara-website`

- 機関名：神奈川県相模原市
- 資料名：相模原市ホームページ（さがみはらし プロフィール）
- URL：https://www.city.sagamihara.kanagawa.jp/kosodate/1026602/sagamiharakids/profile/1012649/1012661.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：神奈川県相模原市ホームページ「このサイトについて」（無断での複製・転載は不可）（https://www.city.sagamihara.kanagawa.jp/about/index.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-14150-1954-sagamihara-city-founded`、`jp-14150-1955-factory-attraction`、`jp-14150-2007-merger`、`jp-14150-2010-designated-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-fukuoka-website`

- 機関名：福岡県福岡市
- 資料名：福岡市ホームページ（福岡市のあゆみ・市制施行・地下鉄の概要）
- URL：https://www.city.fukuoka.lg.jp/shisei/profile/04.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：福岡県福岡市ホームページ「リンク・著作権等」（無断での複製・転載は不可）（https://www.city.fukuoka.lg.jp/sub/tyosakuken.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40130-1889-fukuoka-city-founded`、`jp-40130-1945-fukuoka-air-raid`、`jp-40130-1972-designated-city`、`jp-40130-1975-shinkansen-hakata`、`jp-40130-1978-water-shortage`、`jp-40130-1981-subway-opened`、`jp-40130-1996-canal-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kitakyushu-website`

- 機関名：福岡県北九州市
- 資料名：北九州市ホームページ（7区の紹介）
- URL：https://www.city.kitakyushu.lg.jp/category/90000752.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：福岡県北九州市ホームページ「リンク・著作権」（無断での複製・転載は不可）（https://www.city.kitakyushu.lg.jp/category/file_0003.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40100-1963-designated-city`、`jp-40100-1963-kitakyushu-city-founded`、`jp-40100-1966-dokai-bay`、`jp-40100-1990-space-world`、`jp-40100-1997-eco-town`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kurume-website`

- 機関名：福岡県久留米市
- 資料名：久留米市ホームページ（久留米市の変遷）
- URL：https://www.city.kurume.fukuoka.jp/1050kurashi/2020zeikin/3100siori/files/shisei.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：福岡県久留米市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.kurume.fukuoka.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40203-1889-kurume-city-founded`、`jp-40203-1931-bridgestone`、`jp-40203-1945-air-raid`、`jp-40203-2005-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-sapporo-website`

- 機関名：北海道札幌市
- 資料名：札幌市ホームページ（中央区年表）
- URL：https://www.city.sapporo.jp/chuo/gaiyo/nenpyo.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：北海道札幌市ホームページ「リンク・著作権・免責事項」（無断での複製・転載は不可）（https://www.city.sapporo.jp/s014/4286.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01100-1922-sapporo-city-founded`、`jp-01100-1971-subway-opened`、`jp-01100-1972-winter-olympics`、`jp-01100-1993-sapporo-factory`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-hakodate-website`

- 機関名：北海道函館市
- 資料名：函館市ホームページ（函館市の概要・函館大火）
- URL：https://www.city.hakodate.hokkaido.jp/docs/2014012300506/
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：北海道函館市ホームページ「著作権・免責事項・リンク」（無断での複製・転載は不可）（https://www.city.hakodate.hokkaido.jp/docs/2014021000114/）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01202-1922-hakodate-city-founded`、`jp-01202-1934-hakodate-fire`、`jp-01202-1988-seikan-tunnel`、`jp-01202-2016-hokkaido-shinkansen`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-asahikawa-website`

- 機関名：北海道旭川市
- 資料名：旭川市ホームページ（旭川市のあゆみ・旭川市民の日）
- URL：https://www.city.asahikawa.hokkaido.jp/700/701/summary/p008252.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：北海道旭川市ホームページ「旭川市ホームページについて」（無断での複製・転載は不可）（https://www.city.asahikawa.hokkaido.jp/700/723/728/d054673.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01204-1922-asahikawa-city-founded`、`jp-01204-1940-kokusaku-pulp`、`jp-01204-1967-asahiyama-zoo`、`jp-01204-1972-kaimono-koen`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-naha-website`

- 機関名：沖縄県那覇市
- 資料名：那覇市ホームページ（那覇市のあゆみ）
- URL：https://www.city.naha.okinawa.jp/admin/cityhall/profile/history/ayumi.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：沖縄県那覇市ホームページ「ホームページ利用規約」（無断での複製・転載は不可）（https://www.city.naha.okinawa.jp/about/1005983.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-47201-1921-naha-city-founded`、`jp-47201-1944-naha-air-raid`、`jp-47201-1957-mawashi-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-okinawa-city-website`

- 機関名：沖縄県沖縄市
- 資料名：沖縄市ホームページ（広報おきなわ）
- URL：https://www.city.okinawa.okinawa.jp/kouhou/H26/04/02.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：沖縄県沖縄市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.okinawa.okinawa.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-47-1972-okinawa-reversion`、`jp-47211-1974-okinawa-city-founded`、`jp-47211-2021-arena`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-sendai-website`

- 機関名：宮城県仙台市
- 資料名：仙台市ホームページ（仙台市のあゆみ）
- URL：https://www.city.sendai.jp/sesakukoho/shise/gaiyo/profile/ayumi.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：宮城県仙台市ホームページ「著作権・リンク・免責事項」（無断での複製・転載は不可）（https://www.city.sendai.jp/sesakukoho/chosakuken/index.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-04100-1889-sendai-city-founded`、`jp-04100-1945-sendai-air-raid`、`jp-04100-1964-new-industrial-city`、`jp-04100-1978-miyagi-earthquake`、`jp-04100-1987-subway-opened`、`jp-04100-1989-designated-city`、`jp-04100-2011-east-japan-earthquake`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nagoya-website`

- 機関名：愛知県名古屋市
- 資料名：名古屋市ホームページ（名古屋のあゆみ・略年表）
- URL：https://www.city.nagoya.jp/shisei/gaiyou/1013729/1013736.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：愛知県名古屋市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.nagoya.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-2000-large-store-law-abolished`、`jp-23100-1889-nagoya-city-founded`、`jp-23100-1957-subway-opened`、`jp-23100-1959-ise-bay-typhoon`、`jp-23100-1963-factory-workers-peak`、`jp-23100-2005-aichi-expo`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-hiroshima-website`

- 機関名：広島県広島市
- 資料名：広島市ホームページ（広島市勢要覧）
- URL：https://www.city.hiroshima.lg.jp/shisei/toukei/1006109/1027849/1048203/1048226.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：広島県広島市ホームページ「免責事項」（無断での複製・転載は不可）（https://www.city.hiroshima.lg.jp/about/1010662.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-34100-1889-hiroshima-city-founded`、`jp-34100-1944-mitsubishi-hiroshima`、`jp-34100-1945-atomic-bomb`、`jp-34100-1949-peace-memorial-city-law`、`jp-34100-1994-astram-line`、`jp-34100-2014-landslide`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-niigata-website`

- 機関名：新潟県新潟市
- 資料名：新潟市ホームページ（新潟歴史年表）
- URL：https://www.city.niigata.lg.jp/kanko/bunka/rekishi/niigatasibunshokan/niigatarekisi/nennpyou2112.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：新潟県新潟市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.niigata.lg.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-15100-1889-niigata-city-founded`、`jp-15100-1955-niigata-fire`、`jp-15100-1963-new-industrial-city`、`jp-15100-1964-niigata-earthquake`、`jp-15100-1965-niigata-minamata`、`jp-15100-1982-joetsu-shinkansen`、`jp-15100-2007-designated-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-shizuoka-website`

- 機関名：静岡県静岡市
- 資料名：静岡市ホームページ（静岡市の歴史・区政概要）
- URL：https://www.city.shizuoka.lg.jp/s6725/s012153.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：静岡県静岡市ホームページ「著作権・リンク」（無断での複製・転載は不可）（https://www.city.shizuoka.lg.jp/s009072.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-22100-1889-shizuoka-city-founded`、`jp-22100-2003-shimizu-merger`、`jp-22100-2005-designated-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-hamamatsu-website`

- 機関名：静岡県浜松市
- 資料名：浜松市ホームページ（浜松の歴史・市制記念日）
- URL：https://www.city.hamamatsu.shizuoka.jp/koho2/intro/siseiyouran/p28_29.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：静岡県浜松市ホームページ「サイトポリシー」（無断での複製・転載は不可）（https://www.city.hamamatsu.shizuoka.jp/policy/index.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-22130-1911-hamamatsu-city-founded`、`jp-22130-1945-hamamatsu-air-raid`、`jp-22130-1946-motorcycles`、`jp-22130-2005-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-okayama-website`

- 機関名：岡山県岡山市
- 資料名：岡山市ホームページ（沿革）
- URL：https://www.city.okayama.jp/shisei/0000020678.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：岡山県岡山市ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.city.okayama.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-33100-1889-okayama-city-founded`、`jp-33100-1945-okayama-air-raid`、`jp-33100-1953-factory-ordinance`、`jp-33100-1972-sanyo-shinkansen`、`jp-33100-2009-designated-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kyoto-pref-website`

- 機関名：京都府
- 資料名：京都府ホームページ（山城の災害記録・学研都市のあゆみ・高速道路）
- URL：https://www.pref.kyoto.jp/yamashiro/no-nourin/saigai01.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：京都府ホームページ「著作権・リンク等」（無断での複製・転載は不可）（https://www.pref.kyoto.jp/copyright.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26-1953-minami-yamashiro-flood`、`jp-26-1987-gakken-city-law`、`jp-26-2015-kyoto-jukan-expressway`、`jp-26207-2017-shin-meishin`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-shiga-pref-website`

- 機関名：滋賀県
- 資料名：滋賀県ホームページ（「びわ湖の日」とは？）
- URL：https://www.pref.shiga.lg.jp/biwakatsu/quiz/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：滋賀県ホームページ「著作権・リンクについて」（無断での複製・転載は不可）（https://www.pref.shiga.lg.jp/ab00/9916.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-25-1964-biwako-bridge`、`jp-25-1980-lake-biwa-ordinance`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-okinawa-archives`

- 機関名：沖縄県公文書館
- 資料名：沖縄県公文書館ホームページ（あの日の沖縄）
- URL：https://www.archives.pref.okinawa.jp/news/that_day/4704
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：沖縄県公文書館ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.archives.pref.okinawa.jp/）
- 規約の確認：要確認（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-47-1972-okinawa-reversion`、`jp-47211-1970-koza-riot`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-tokyo-metro-website`

- 機関名：東京都
- 資料名：東京都ホームページ（都政のしくみ：都と特別区）
- URL：https://www.metro.tokyo.lg.jp/tosei/tokyoto/profile/gaiyo/shikumi/shikumi08
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：東京都ホームページ「著作権・リンクについて」（無断での複製・転載は不可）（https://www.metro.tokyo.lg.jp/policy/chosakuken）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-13-1952-ward-mayor-appointed`、`jp-13-1964-olympics`、`jp-13-1975-ward-mayor-elected`、`jp-13104-1991-tokyo-metropolitan-government`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-jma-weather-disasters`

- 機関名：気象庁
- 資料名：災害をもたらした気象事例
- URL：https://www.data.jma.go.jp/stats/data/bosai/report/index_1945.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて）（https://www.jma.go.jp/jma/kishou/info/coment.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「災害をもたらした気象事例」（気象庁）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01-1954-toyamaru`、`jp-09-1947-kathleen`、`jp-09-1998-nasu-flood`、`jp-10-1947-kathleen`、`jp-11-1947-kathleen`、`jp-12-2019-boso-typhoon`、`jp-14-1999-kurokura-river`、`jp-15-1963-heavy-snow`、`jp-22-1958-kanogawa-typhoon`、`jp-22-2021-atami-debris-flow`、`jp-23-1959-isewan-typhoon`、`jp-23-2000-tokai-heavy-rain`、`jp-29-2011-kii-flood`、`jp-30-1953-kishu-flood`、`jp-30-2011-kii-flood`、`jp-34-1945-makurazaki-typhoon`、`jp-34-1999-june-heavy-rain`、`jp-43-1953-june-flood`、`jp-43-2020-july-heavy-rain`
- 利用条件メモ：事実カードに使う（P17）。台風・大雨・大雪（1945年〜）。

### `jp-jma-earthquake-table`

- 機関名：気象庁
- 資料名：過去の地震津波災害・日本付近で発生した主な被害地震
- URL：https://www.data.jma.go.jp/eqev/data/higai/higai1996-new.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて）（https://www.jma.go.jp/jma/kishou/info/coment.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「過去の地震津波災害・日本付近で発生した主な被害地震」（気象庁）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01-1993-southwest-offshore-earthquake`、`jp-01-2018-iburi-earthquake`、`jp-04-2008-iwate-miyagi-earthquake`、`jp-15-2004-chuetsu-earthquake`、`jp-15-2007-chuetsu-oki-earthquake`、`jp-23-1945-mikawa-earthquake`、`jp-30-1946-nankai-earthquake`、`jp-40-2005-fukuoka-west-offshore-earthquake`
- 利用条件メモ：事実カードに使う（P17）。地震の規模と被害の表。

### `jp-bunka-world-heritage`

- 機関名：文化庁
- 資料名：日本の世界遺産一覧
- URL：https://www.bunka.go.jp/seisaku/bunkazai/shokai/sekai_isan/ichiran/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約）（https://www.mext.go.jp/b_menu/1351168.htm）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「日本の世界遺産一覧」（文化庁）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01-2005-shiretoko-world-heritage`、`jp-09-1999-nikko-world-heritage`、`jp-10-2014-tomioka-world-heritage`、`jp-15-2024-sado-world-heritage`、`jp-22-2013-fuji-world-heritage`、`jp-28-1993-himeji-castle-world-heritage`、`jp-29-1993-horyuji-world-heritage`、`jp-30-2004-kii-world-heritage`、`jp-34-1996-world-heritage`、`jp-40-2017-okinoshima-world-heritage`、`jp-47-2000-gusuku-world-heritage`
- 利用条件メモ：事実カードに使う（P17）。文化庁ホームページは、文部科学省ウェブサイト利用規約に従って利用するよう定めている（https://www.bunka.go.jp/bunkacho_homepage/index.html）。

### `jp-mext-nuclear-damage`

- 機関名：文部科学省
- 資料名：JCO臨界事故の原子力損害賠償の資料
- URL：https://www.mext.go.jp/b_menu/shingi/chousa/kaihatu/016/shiryo/__icsFiles/afieldfile/2011/04/20/1305111_5.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（文部科学省ウェブサイト利用規約）（https://www.mext.go.jp/b_menu/1351168.htm）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「JCO臨界事故の原子力損害賠償の資料」（文部科学省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-08-1999-jco-accident`
- 利用条件メモ：事実カードに使う（P17）。

### `jp-moe-white-paper`

- 機関名：環境省
- 資料名：平成18年版 環境白書
- URL：https://www.env.go.jp/policy/hakusyo/h18/html/kh0601030200.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（環境省ホームページ「利用規約・免責事項・著作権」）（https://www.env.go.jp/mail.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「平成18年版 環境白書」（環境省）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43-1956-minamata-disease`
- 利用条件メモ：事実カードに使う（P17）。

### `jp-miyagi-pref-website`

- 機関名：宮城県
- 資料名：宮城県ホームページ（東日本大震災の概要）
- URL：https://www.pref.miyagi.jp/site/miyagifukkounotabi/overview/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：宮城県ホームページ「リンク・著作権・免責事項」（無断での複製・転用は不可）（https://www.pref.miyagi.jp/soshiki/kohou/site-riyou.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-04-2011-great-east-japan-earthquake`、`jp-04100-1964-new-industrial-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-saitama-pref-website`

- 機関名：埼玉県
- 資料名：埼玉県ホームページ（埼玉県のあゆみ）
- URL：https://www.pref.saitama.lg.jp/a0206/a310/a2025_01_sousetu-02.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：埼玉県ホームページ「著作権・リンクについて」（許可のない転載は不可）（https://www.pref.saitama.lg.jp/a0301/tyosaku-rinku.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-11-1970-population-growth`、`jp-11-1982-shinkansen`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kanagawa-pref-website`

- 機関名：神奈川県
- 資料名：神奈川県ホームページ（企業庁の沿革・人口の動向）
- URL：https://www.pref.kanagawa.jp/docs/yt7/top/introduction/p28663.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：神奈川県ホームページ「サイトポリシー」（著作権法で認められた範囲の利用。出典の記載が必要）（https://www.pref.kanagawa.jp/master/sitepolicy.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-14-1947-sagami-dam`、`jp-14-2006-second-largest-population`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-okinawa-pref-website`

- 機関名：沖縄県
- 資料名：沖縄県ホームページ（首里城の復興）
- URL：https://www.pref.okinawa.jp/machizukuri/toshi/1012859/1023581/1012890.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：沖縄県ホームページ「サイトの免責事項・著作権・リンク・バナー」（無断での転用は不可）（https://www.pref.okinawa.lg.jp/about/1018114.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-47-2019-shuri-castle-fire`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-tsukuba-website`

- 機関名：茨城県つくば市
- 資料名：つくば市ホームページ（筑波研究学園都市のあゆみ）
- URL：https://www.city.tsukuba.lg.jp/soshikikarasagasu/toshikeikakubutoshikeikakuka/gyomuannai/4/3/1002136.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：つくば市ホームページ「著作権」（営利目的の複製・改変は不可）（https://www.city.tsukuba.lg.jp/about/1002981.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-08-1985-tsukuba-expo`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nose-website`

- 機関名：大阪府能勢町
- 資料名：能勢町ホームページ（能勢町のあゆみ）
- URL：https://www.town.nose.osaka.jp/soshiki/soumuka/seisakusuishin/gaiyou/998.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：能勢町ホームページ「著作権について」（無断での複製・転用は不可）（https://www.town.nose.osaka.jp/chosakuken.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27322-1997-dioxin`、`jp-27322-2016-school-merger`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-omuta-miike-coalmines`

- 機関名：福岡県大牟田市
- 資料名：大牟田の近代化産業遺産ホームページ（三池炭鉱の年表）
- URL：https://www.miike-coalmines.jp/chronology.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：大牟田の近代化産業遺産ホームページの掲載情報（利用条件のページをまだ確認できていない）（https://www.miike-coalmines.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40-1960-miike-dispute`、`jp-40-1963-mikawa-mine-explosion`、`jp-40-1997-miike-closure`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-osaka-city-website`

- 機関名：大阪府大阪市
- 資料名：大阪市ホームページ（大阪市会「市会のあゆみ」）
- URL：https://www.city.osaka.lg.jp/shikai/page/0000001377.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：大阪市ホームページ「著作権・免責」の利用ルール（複製・公衆送信・翻案・商用利用が可能。出典の記載が必要）（https://www.city.osaka.lg.jp/main/site_policy/0000000124.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「市会のあゆみ」（大阪市）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26100-1956-designated-city`、`jp-27100-1889-osaka-city-founded`、`jp-27100-1925-great-osaka`、`jp-27100-1933-midosuji-line`、`jp-27100-1956-designated-city`、`jp-27100-1985-factories-peak`、`jp-28100-1956-designated-city`
- 利用条件メモ：事実カードに使う。

### `jp-suita-website`

- 機関名：大阪府吹田市
- 資料名：吹田市公式ウェブサイト（吹田市の沿革）
- URL：https://www.city.suita.osaka.jp/shisei/1018754/1018755/1012273.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：吹田市「著作権について」（無断での複製・転用は不可）（https://www.city.suita.osaka.jp/about/1029496.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27-1962-senri-new-town`、`jp-27-1970-osaka-expo`、`jp-27205-1940-suita-city-founded`、`jp-27205-1970-midosuji-line-esaka`、`jp-27205-1984-suita-yard-closed`、`jp-27205-2020-core-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-ikeda-website`

- 機関名：大阪府池田市
- 資料名：池田市ホームページ（市の沿革）
- URL：https://www.city.ikeda.osaka.jp/material/files/group/39/6ennkaku.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：池田市「著作権について」（無断での複製・転用は不可）（https://www.city.ikeda.osaka.jp/homepage/copyright.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27204-1939-ikeda-city-founded`、`jp-27204-1945-air-raids`、`jp-27204-1961-ricoh-daihatsu-plants`、`jp-27204-1972-fushiodai`、`jp-27204-1981-ricoh-chips`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-takatsuki-website`

- 機関名：大阪府高槻市
- 資料名：高槻市ホームページ（市の沿革）
- URL：https://www.city.takatsuki.osaka.jp/uploaded/attachment/58620.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：高槻市「著作権について」（無断使用・無断転載は不可）（https://www.city.takatsuki.osaka.jp/soshiki/6/38436.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27207-1943-takatsuki-city-founded`、`jp-27207-1963-population`、`jp-27207-1973-takatsuki-population-boom`、`jp-27207-2003-core-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-ibaraki-website`

- 機関名：大阪府茨木市
- 資料名：茨木市ホームページ（市のあゆみ）
- URL：https://www.city.ibaraki.osaka.jp/kikou/kikaku/machimiryoku/menu/ibarakicity/ayumi.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：茨木市「著作権・リンク」（無断での複製・転用は不可）（https://www.city.ibaraki.osaka.jp/aboutsite/copyright.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27211-1948-ibaraki-city-founded`、`jp-27211-1967-heavy-rain`、`jp-27211-1970-expo-gateway`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-minoh-website`

- 機関名：大阪府箕面市
- 資料名：箕面市ホームページ（市制施行70周年、北大阪急行線の延伸）
- URL：https://www.city.minoh.lg.jp/kouhou/houdou/shiseisekou70syuunen.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：箕面市「このサイトの使い方・考え方」（文章は出所を明示すれば転載できる。画像は不可）（https://www.city.minoh.lg.jp/about.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27203-1990-osaka-monorail`、`jp-27205-1970-midosuji-line-esaka`、`jp-27220-1948-merger`、`jp-27220-1956-minoh-city-founded`、`jp-27220-1968-semba-textile-wholesalers`、`jp-27220-2024-kita-osaka-kyuko-extension`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-settsu-website`

- 機関名：大阪府摂津市
- 資料名：摂津市ホームページ（市制施行50周年）
- URL：https://www.city.settsu.osaka.jp/material/files/group/27/91000556.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：摂津市「著作権について」（無断での複製・転用は不可）（https://www.city.settsu.osaka.jp/soshiki/shichoukoushitsu/kouhouka/homepage/6297.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27224-1964-shinkansen-yard`、`jp-27224-1966-settsu-city-founded`、`jp-27224-1997-osaka-monorail-settsu`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-shimamoto-website`

- 機関名：大阪府島本町
- 資料名：島本町ホームページ（第五次島本町総合計画 素案「島本町のあゆみ」）
- URL：https://www.town.shimamoto.lg.jp/uploaded/attachment/3694.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：島本町「著作権」（無断での複製・転用は不可）（https://www.town.shimamoto.lg.jp/site/userguide/1984.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27301-1940-shimamoto-town-founded`、`jp-27301-1964-sumitomo-special-metals`、`jp-27301-1967-heavy-rain`、`jp-27301-1987-population`、`jp-27301-2008-jr-shimamoto-station`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-osaka-pref-website`

- 機関名：大阪府
- 資料名：大阪府ホームページ（町村の将来のあり方に関する勉強会 能勢町、千里ニュータウンの再生について、大阪モノレール）
- URL：https://www.pref.osaka.lg.jp/jumachi/senri/index.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：大阪府「このサイトのご利用について」（無断使用・無断転載は不可）（https://www.pref.osaka.lg.jp/o070050/koho/information/use.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27-1962-senri-new-town`、`jp-27203-1990-osaka-monorail`、`jp-27211-2007-saito-monorail`、`jp-27224-1997-osaka-monorail-settsu`、`jp-27322-1956-nose-town-founded`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。府の推計人口の数値は使わない。

### `jp-sakai-website`

- 機関名：大阪府堺市
- 資料名：堺市ホームページ（戦後80年 1945年の出来事）
- URL：https://www.city.sakai.lg.jp/shisei/jinken/jinken/80year/1945dekigoto.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：堺市「リンク・著作権等について」（無断での複製・転用は不可）（https://www.city.sakai.lg.jp/aboutweb/linkchosakuken.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27100-1945-osaka-air-raid`、`jp-27140-1889-sakai-city-founded`、`jp-27140-2006-designated-city`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-expo70-park-website`

- 機関名：大阪府・万博記念公園マネジメント・パートナーズ
- 資料名：万博記念公園（大阪万博）
- URL：https://www.expo70-park.jp/cause/expo/
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：万博記念公園「サイトポリシー」（無断使用・無断転載は不可）（https://www.expo70-park.jp/other/site-policy/）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27-1970-osaka-expo`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-jma-earthquake-reports`

- 機関名：気象庁
- 資料名：災害時地震報告 平成30年6月18日大阪府北部の地震
- URL：https://www.jma.go.jp/jma/kishou/books/saigaiji/saigaiji_201804.pdf
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（気象庁ホームページについて）（https://www.jma.go.jp/jma/kishou/info/coment.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：「災害時地震報告 平成30年6月18日大阪府北部の地震」（気象庁）をもとに作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27-2018-osaka-north-earthquake`
- 利用条件メモ：事実カードに使う。

### `jp-sanda-website`

- 機関名：兵庫県三田市
- 資料名：三田市ホームページ（三田市ができるまで、都市計画マスタープラン）
- URL：https://www.city.sanda.lg.jp/soshiki/2/gyomu/kids/135.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：三田市「著作権について」（出所を明示すれば引用・転載・複製できる）（https://www.city.sanda.lg.jp/homepage/copyright.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28219-1958-sanda-city-founded`、`jp-28219-1987-fastest-growing-city`、`jp-28219-1987-technopark`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-inagawa-website`

- 機関名：兵庫県猪名川町
- 資料名：猪名川町ホームページ（位置・沿革、猪名川町の歴史年表）
- URL：https://www.town.inagawa.lg.jp/soshiki/1004/gyomu/10/894.html
- 取得日：2026-12-29（データファイルに記録された取得日のうち最新）
- ライセンス：猪名川町「このサイトについて」（無断での複製・転用は不可）（https://www.town.inagawa.lg.jp/1504.html）
- 規約の確認：確認済み（2026-12-29）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28301-1955-inagawa-town-founded`、`jp-28301-1975-nissei-new-town`、`jp-28301-1978-nose-railway-nissei-line`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-erca-air-pollution-lawsuits`

- 機関名：独立行政法人 環境再生保全機構
- 資料名：記録で見る大気汚染と裁判（尼崎）
- URL：https://www.erca.go.jp/yobou/saiban/amagasaki/
- 取得日：2026-12-28（データファイルに記録された取得日のうち最新）
- ライセンス：環境再生保全機構ホームページの掲載情報（ページに「All rights Reserved」の表示。二次利用の条件は未確認）（https://www.erca.go.jp/yobou/saiban/amagasaki/）
- 規約の確認：要確認（2026-12-28）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28202-2000-air-pollution-settlement`
- 利用条件メモ：事実カードでは、ページに書かれた事実（日付・出来事）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-yokohama-statistics-portal`

- 機関名：神奈川県横浜市
- 資料名：横浜市統計ポータルサイト 長期時系列データ（人口・世帯）
- URL：https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/jinko/choki.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：神奈川県横浜市「横浜市統計ポータルサイト 長期時系列データ（人口・世帯）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-14100.aging_rate`、`jp-14100.child_population_share`、`jp-14100.households`、`jp-14100.population`、`jp-14100.working_age_share`
- 利用条件メモ：横浜市のオープンデータカタログに CC BY 4.0 で登録されている（政策経営局「長期時系列データ（人口・世帯）」）。

### `jp-nagoya-statistics`

- 機関名：愛知県名古屋市
- 資料名：名古屋市の統計（人口の推移、国勢調査の年齢別人口、普通会計決算額の長期推移、地価公示の平均価格）
- URL：https://www.city.nagoya.jp/shisei/toukei/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：愛知県名古屋市「名古屋市の統計（人口の推移、国勢調査の年齢別人口、普通会計決算額の長期推移、地価公示の平均価格）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-23100.aging_rate`、`jp-23100.child_population_share`、`jp-23100.households`、`jp-23100.ordinary_account_expenditure`、`jp-23100.ordinary_account_revenue`、`jp-23100.population`、`jp-23100.residential_land_price_before_1983`、`jp-23100.working_age_share`
- 利用条件メモ：それぞれのページに、CC BY 4.0 で使えると書かれている。ページ：人口の推移 https://www.city.nagoya.jp/shisei/toukei/1003703/1003706/1003711.html 、国勢調査 https://www.city.nagoya.jp/somu/page/0000086727.html 、財政 https://www.city.nagoya.jp/somu/page/0000077223.html 、地価 https://www.city.nagoya.jp/shisei/toukei/1003703/1003773/1004005/1036419/1004009.html

### `jp-kanagawa-population-statistics`

- 機関名：神奈川県
- 資料名：神奈川県人口統計調査 人口と世帯（市区町村別）
- URL：https://catalog.opendata.pref.kanagawa.jp/dataset?q=神奈川県人口統計調査
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：神奈川県「神奈川県人口統計調査 人口と世帯（市区町村別）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-14130.households`、`jp-14130.population`、`jp-14150.households`、`jp-14150.population`
- 利用条件メモ：神奈川県オープンデータカタログサイトに、年ごとのデータセットが CC BY 4.0 で登録されている。

### `jp-kanagawa-land-price-survey`

- 機関名：神奈川県
- 資料名：神奈川県地価調査 市区町村別平均価格の推移表（住宅地）
- URL：https://catalog.opendata.pref.kanagawa.jp/dataset/7ce545f8a21d06bf91c2b997c3429def
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：神奈川県「神奈川県地価調査 市区町村別平均価格の推移表（住宅地）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/fetch_jp_land_price_early.py`）、APIキー：不要
- 使うデータ：`jp-14100.residential_land_price_before_1983`、`jp-14130.residential_land_price_before_1983`、`jp-14150.residential_land_price_before_1983`
- 利用条件メモ：神奈川県オープンデータカタログサイトに CC BY 4.0 で登録されている。

### `jp-kyoto-pref-statistical-yearbook`

- 機関名：京都府
- 資料名：京都府統計書 第2章 市区町村別推計人口
- URL：https://data.bodik.jp/dataset/260002_tokeisyo0205
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：京都府「京都府統計書 第2章 市区町村別推計人口」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-26204.population`、`jp-26206.population`、`jp-26207.population`、`jp-26208.population`、`jp-26209.population`、`jp-26210.population`、`jp-26211.population`
- 利用条件メモ：BODIK（自治体のオープンデータのカタログ）に CC BY 4.0 で登録されている。各年の Excel は京都府のサイトにあり、同じデータセットに含まれる。

### `jp-nagaokakyo-statistics`

- 機関名：京都府長岡京市
- 資料名：長岡京市統計書 2-1 世帯数・人口の推移
- URL：http://www.city.nagaokakyo.lg.jp/0000015707.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：京都府長岡京市「長岡京市統計書 2-1 世帯数・人口の推移」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-26209.households`
- 利用条件メモ：BODIK に「長岡京市 統計書」として CC BY 4.0 で登録されている（https://data.bodik.jp/dataset/262099_toukei）。

### `jp-okinawa-population-estimates`

- 機関名：沖縄県
- 資料名：沖縄県推計人口（長期時系列統計データ）
- URL：https://data.bodik.jp/dataset/470007_estimatespopulation_longtermseries
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：沖縄県「沖縄県推計人口（長期時系列統計データ）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-47201.population`、`jp-47211.population`
- 利用条件メモ：BODIK に CC BY 4.0 で登録されている。

### `jp-okinawa-city-statistics`

- 機関名：沖縄県沖縄市
- 資料名：沖縄市統計書 人口および世帯数の推移
- URL：https://data.bodik.jp/dataset/472115_jinkouoyobisetaisuunosuii_2022
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：沖縄県沖縄市「沖縄市統計書 人口および世帯数の推移」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-47211.households`、`jp-47211.population`
- 利用条件メモ：BODIK に CC BY 4.0 で登録されている。

### `jp-kumamoto-city-statistics`

- 機関名：熊本県熊本市
- 資料名：熊本市統計書 T02010 熊本市の人口の推移
- URL：https://data.bodik.jp/dataset/431001_t02010
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.digital.go.jp/resources/open_data/public_data_license_v1.0）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：熊本県熊本市「熊本市統計書 T02010 熊本市の人口の推移」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-43100.households`、`jp-43100.population`
- 利用条件メモ：BODIK に PDL1.0 で登録されている。データセットの説明に、出典は「熊本市統計書」と記載するように書かれている。

### `jp-wakayama-city-census`

- 機関名：和歌山県和歌山市
- 資料名：国勢調査-男女別、人口・世帯数の推移
- URL：https://data.bodik.jp/dataset/302015_population_npc_02
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.digital.go.jp/resources/open_data/public_data_license_v1.0）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：和歌山県和歌山市「国勢調査-男女別、人口・世帯数の推移」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/census_age_books.py`）、APIキー：不要
- 使うデータ：`jp-30201.aging_rate`、`jp-30201.child_population_share`、`jp-30201.households`、`jp-30201.working_age_share`
- 利用条件メモ：BODIK に PDL1.0 で登録されている。

### `jp-shinjuku-census-ages`

- 機関名：東京都新宿区
- 資料名：新宿区の年齢3区分別人口の推移（2015年国勢調査）
- URL：https://catalog.data.metro.tokyo.lg.jp/dataset/t131041d0000000015
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 3.0（CC BY 3.0）（http://creativecommons.org/licenses/by/3.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：東京都新宿区「新宿区の年齢3区分別人口の推移（2015年国勢調査）」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/census_age_books.py`）、APIキー：不要
- 使うデータ：`jp-13104.aging_rate`、`jp-13104.child_population_share`、`jp-13104.working_age_share`
- 利用条件メモ：東京都オープンデータカタログサイトでは CC BY 4.0、データのファイルでは CC BY 3.0 と書かれている。

### `jp-shizuoka-city-statistics`

- 機関名：静岡県静岡市
- 資料名：静岡市統計書 2-5 人口の推移
- URL：https://www.city.shizuoka.lg.jp/s2934/s013100.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：クリエイティブ・コモンズ 表示 4.0 国際（CC BY 4.0）（https://creativecommons.org/licenses/by/4.0/deed.ja）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 加工したことの表示：静岡県静岡市「静岡市統計書 2-5 人口の推移」を加工して作成
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/toki_data/open_city_series.py`）、APIキー：不要
- 使うデータ：`jp-22100.households`、`jp-22100.population`
- 利用条件メモ：静岡市統計書のページに CC BY 4.0 の表示がある。

### `jp-shugiin-laws`

- 機関名：衆議院
- 資料名：制定法律情報
- URL：https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/menu.htm
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.shugiin.go.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1962-new-industrial-cities-law`、`jp-1978-depressed-industries-law`、`jp-2002-factory-limits-abolished`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。法律の本文は、著作権法第13条により著作権の対象にならない。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-moe-ground-subsidence`

- 機関名：環境省
- 資料名：全国地盤環境情報ディレクトリ
- URL：https://www.env.go.jp/water/jiban/directory/index.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：公共データ利用規約（第1.0版）（PDL1.0）（https://www.env.go.jp/mail.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28202-1957-industrial-water-law`、`jp-28207-1963-industrial-water-law`
- 利用条件メモ：出典を記載すれば、複製・編集・加工して利用できる。加工したときは、そのことと主体を書く。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-fukuoka-pref-website`

- 機関名：福岡県
- 資料名：福岡県庁ホームページ
- URL：https://www.pref.fukuoka.lg.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.pref.fukuoka.lg.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40-1992-toyota-kyushu`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-shizuoka-pref-website`

- 機関名：静岡県
- 資料名：静岡県公式ホームページ
- URL：https://www.pref.shizuoka.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：静岡県「著作権・リンクについて」（https://www.pref.shizuoka.jp/about/link.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-22100-1939-nippon-light-metal`
- 利用条件メモ：私的な利用など著作権法で認められた範囲を超える複製・転用は禁止。個別のページへのリンクは拒まれていない（県はトップページへのリンクを勧め、リンクしたときの連絡を求めている）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-asahikawa-city-centre-plan`

- 機関名：北海道旭川市
- 資料名：旭川市中心市街地活性化基本計画（内閣府 地方創生推進事務局のサイトに掲載）
- URL：https://www.chisou.go.jp/tiiki/chukatu/pdf_nintei/105_asahikawa_full.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.chisou.go.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01204-2009-marui-imai-closed`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-hokudai-repository`

- 機関名：北海道大学
- 資料名：北海道大学学術成果コレクション（HUSCAP）「構造不況地域における労働市場の変貌」
- URL：https://eprints.lib.hokudai.ac.jp/dspace/bitstream/2115/88042/1/vol_28.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://eprints.lib.hokudai.ac.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-01202-1978-depressed-region`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。論文の著作権は著者などにある。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-revic-website`

- 機関名：株式会社地域経済活性化支援機構
- 資料名：ニュースリリース
- URL：https://www.revic.co.jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.revic.co.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-47201-2014-okinawa-mitsukoshi-closure`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-mhi-website`

- 機関名：三菱重工業株式会社
- 資料名：事業所の紹介・沿革
- URL：https://www.mhi.com/jp/company/location
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：三菱重工「サイトのご利用条件」（https://www.mhi.com/jp/conditions.html）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-14100-1983-yokohama-shipyard-moved`、`jp-34100-1944-mitsubishi-hiroshima`
- 利用条件メモ：私的な利用など著作権法で認められた範囲を超える複製・転用は禁止。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-kobelco-website`

- 機関名：株式会社神戸製鋼所
- 資料名：歴史・あゆみ／決算説明資料
- URL：https://www.kobelco.co.jp/about_kobelco/outline/history/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.kobelco.co.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-28100-1959-nadahama-blast-furnace`、`jp-28100-2017-kobe-works-consolidation`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-sharp-website`

- 機関名：シャープ株式会社
- 資料名：ニュースリリース
- URL：https://corporate.jp.sharp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://corporate.jp.sharp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27140-2009-sharp-lcd-plant`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-honda-newsroom`

- 機関名：本田技研工業株式会社
- 資料名：ニュースリリース
- URL：https://global.honda/jp/news/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://global.honda/jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-22130-2008-honda-motorcycles-moved`、`jp-43403-2008-honda-large-motorcycles`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nissan-newsroom`

- 機関名：日産自動車株式会社
- 資料名：日産自動車ニュースルーム
- URL：https://global.nissannews.com/ja-JP/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：日産自動車ニュースルーム「利用規約」（https://global.nissannews.com/ja-JP/pages/terms-of-use-jp）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-1999-nissan-revival-plan`
- 利用条件メモ：画像・動画などの営利目的の利用は禁止（使っていない）。リンクはトップページにする。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-toyota-kyushu`

- 機関名：トヨタ自動車九州株式会社
- 資料名：会社案内
- URL：https://www.toyota-kyushu.com/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.toyota-kyushu.com/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-40-1992-toyota-kyushu`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-nidec-website`

- 機関名：ニデック株式会社
- 資料名：ニュースリリース
- URL：https://www.nidec.com/jp/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：ニデック「このサイトについて」（https://www.nidec.com/jp/sitepolicy/）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-26208-2019-nidec-park-plan`
- 利用条件メモ：閲覧・印刷・ダウンロードは、私的または非商用の目的に限る。内容の改変・頒布は禁止。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-mitsubishi-electric-website`

- 機関名：三菱電機株式会社
- 資料名：Our Stories（シリコンアイランドの記事）
- URL：https://www.mitsubishielectric.co.jp/our-stories/articles/focus/silicon-island/
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：三菱電機「ウェブサイト利用規約」（https://www.mitsubishielectric.co.jp/ja/terms/）
- 規約の確認：確認済み（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不可
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-43-1967-first-chip-plant-in-kyushu`
- 利用条件メモ：私的な利用など著作権法で認められた範囲を超える複製・転用は禁止。リンクは条件つきで認められている（フレームの中に表示しない、三菱電機のサイトだと分かるようにする、など）。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-wakayama-pref-assembly`

- 機関名：和歌山県議会
- 資料名：和歌山県議会 会議録
- URL：https://www.pref.wakayama.lg.jp/gijiroku/p042248.html
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.pref.wakayama.lg.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-30201-1961-wakayama-steelworks`、`jp-30201-2021-one-blast-furnace`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。会議での議員の発言の記録なので、発言に出てくる年と数だけを使う。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-komazawa-steelworks`

- 機関名：駒澤大学（小林正人）
- 資料名：日本の製鉄所の資料（新日本製鐵 堺製鉄所 1981年）
- URL：https://www.komazawa-u.ac.jp/~kobamasa/lecture/japaneco/steelplant/sns81.pdf
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.komazawa-u.ac.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27140-1965-sakai-steelworks`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。高炉が止まった時期の注記（1983年以降）は、ほかの資料（1990年）と合わないので使わない。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-jstage-tetsu-to-hagane`

- 機関名：一般社団法人日本鉄鋼協会
- 資料名：鉄と鋼 100巻1号「製銑技術の100年」（J-STAGE）
- URL：https://www.jstage.jst.go.jp/article/tetsutohagane/100/1/100_100_TETSU-2013-081/_html/-char/ja
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.jstage.jst.go.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-27140-1990-sakai-blast-furnace-stopped`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。論文の著作権は学会などにある。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

### `jp-jstage-steel-restructuring`

- 機関名：J-STAGE（学会誌の論文）
- 資料名：日本の大手鉄鋼産業の再編についての論文（2025年）
- URL：https://www.jstage.jst.go.jp/article/sisj/2025/40/2025_177/_pdf/-char/ja
- 取得日：2026-12-30（データファイルに記録された取得日のうち最新）
- ライセンス：要確認（規約のページを見つけられていない）（https://www.jstage.jst.go.jp/）
- 規約の確認：要確認（2026-12-30）
- クレジット表示：要（下の「ゲーム内クレジット」に載せる）
- 再配布（生データをリポジトリに置くこと）：不明（置かない）
- 取得方法：ファイルのダウンロード（`scripts/build_event_cards.py`）、APIキー：不要
- 使うデータ：`jp-30201-2021-one-blast-furnace`
- 利用条件メモ：利用規約のページを自動では見つけられず、本文を読めていない（2026-12-30）。論文の著作権は学会などにある。事実カードでは、ページに書かれた事実（日付・出来事・数）だけを自分の言葉で書き、文章は引用しない。生データはリポジトリに置かない。

## ゲーム内クレジット

表示義務のあるものを、画面に出す文面どおりに並べる。

- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「労働力調査」（総務省統計局）
  - 「労働力調査 長期時系列データ」（総務省統計局）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「毎月勤労統計調査」（厚生労働省）
  - 「毎月勤労統計調査」（厚生労働省）を加工して作成
- このサービスは、日本銀行時系列統計データ検索サイトの API 機能を使用しています。サービスの内容は日本銀行によって保証されたものではありません。
- 出典：日本銀行「プライムレート（主要行）の推移」
- 出典：住宅金融支援機構「（参考）旧公庫融資基準金利の推移」
- 出典：「国債金利情報」（財務省）（https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm）
  - 「国債金利情報」（財務省）（https://www.mof.go.jp/jgbs/reference/interest_rate/index.htm）を加工して作成
- 出典：「財務省貿易統計」（財務省）（https://www.customs.go.jp/toukei/suii/html/time.htm）
  - 「財務省貿易統計」（財務省）（https://www.customs.go.jp/toukei/suii/html/time.htm）を加工して作成
- 出典：「地価公示」（国土交通省）（https://www.mlit.go.jp/totikensangyo/totikensangyo_fr4_000043.html）
  - 「地価公示」（国土交通省）（https://www.mlit.go.jp/totikensangyo/totikensangyo_fr4_000043.html）を加工して作成
- 出典：「建築着工統計調査」（国土交通省）（https://www.mlit.go.jp/sogoseisaku/jouhouka/sosei_jouhouka_tk4_000002.html）
  - 「建築着工統計調査」（国土交通省）（https://www.mlit.go.jp/sogoseisaku/jouhouka/sosei_jouhouka_tk4_000002.html）を加工して作成
- 出典：国土交通省ウェブサイト
  - 国土交通省ウェブサイトの資料を加工して作成
- The World Bank: World Development Indicators: United Nations Population Division, World Population Prospects / International Monetary Fund, International Financial Statistics / 各国の統計機関（CC BY 4.0）
- Source: Board of Governors of the Federal Reserve System (US), H.15 Selected Interest Rates
- Source: U.S. Bureau of Labor Statistics
- This product uses FHFA Data but is neither endorsed nor certified by FHFA.
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「学校基本調査」（文部科学省）
  - 「学校基本調査 年次統計」（文部科学省）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「国勢調査」（総務省統計局）
  - 「国勢調査」（総務省統計局）を加工して作成
- 出典：統計ダッシュボード（https://dashboard.e-stat.go.jp/）のデータを加工して作成。このサービスは、統計ダッシュボードのAPI機能を使用していますが、サービスの内容は国によって保証されたものではありません。
  - 統計ダッシュボード（https://dashboard.e-stat.go.jp/）のデータを加工して作成
- 出典：OECD Data Explorer（OECD）のデータを加工して作成
- U.S. Department of Education, National Center for Education Statistics, Digest of Education Statistics, Table 302.10
- Source: U.S. Census Bureau, Current Population Survey, March and Annual Social and Economic Supplements, Table HH-4
- Source: U.S. Census Bureau, Quarterly Retail E-Commerce Sales
- The World Bank: Commodity Price Data (The Pink Sheet): World Bank（CC BY 4.0）
  - World Bank Commodity Price Data（The Pink Sheet）の原油価格（Brent・Dubai・WTI の平均）をもとに作成
- Feenstra, Robert C., Robert Inklaar and Marcel P. Timmer (2015), "The Next Generation of the Penn World Table", American Economic Review, 105(10), 3150-3182（www.ggdc.net/pwt）／Penn World Table version 11.0, Groningen Growth and Development Centre, doi:10.34894/FABVLR（CC BY 4.0）
  - Penn World Table 11.0 の rgdpo をもとに作成
- 出典：「国民経済計算 四半期別GDP速報（2020年基準・2008SNA）統計表一覧 実質暦年」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/files_sokuhou.html）
  - 「国民経済計算 四半期別GDP速報（2020年基準・2008SNA）統計表一覧 実質暦年」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/sokuhou/files/files_sokuhou.html）を加工して作成
- 出典：「2015年（平成27年）基準支出側GDP系列簡易遡及」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/h27_retroactive/27kani_top.html）
  - 「2015年（平成27年）基準支出側GDP系列簡易遡及」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/h27_retroactive/27kani_top.html）を加工して作成
- 出典：「1998年度国民経済計算（1990基準・68SNA）」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/kakuhou/files/h10/12annual_report_j.html）
  - 「1998年度国民経済計算（1990基準・68SNA）」（内閣府経済社会総合研究所）（https://www.esri.cao.go.jp/jp/sna/data/data_list/kakuhou/files/h10/12annual_report_j.html）を加工して作成
- 出典：「年次経済報告」「年次経済財政報告」（内閣府）（https://www5.cao.go.jp/keizai3/keizaiwp/index.html）
  - 「年次経済報告」「年次経済財政報告」（内閣府）をもとに作成
- 出典：「年次世界経済報告」（内閣府）（https://www5.cao.go.jp/keizai3/sekaikeizaiwp/index.html）
  - 「年次世界経済報告」（内閣府）をもとに作成
- 出典：「世界経済の潮流」（内閣府）（https://www5.cao.go.jp/j-j/sekai_chouryuu/index.html）
  - 「世界経済の潮流」（内閣府）をもとに作成
- Source: Board of Governors of the Federal Reserve System (US), Monetary Policy Report
- 出典：宝塚市「年別推計人口（昭和29年から）」（https://www.city.takarazuka.hyogo.jp/1060687/1060729/1009913/index.html）
  - 宝塚市「年別推計人口（昭和29年から）」を加工して作成
- 出典：宝塚市「宝塚市統計書（令和7年版）」（https://www.city.takarazuka.hyogo.jp/1060687/1060729/1009913/1018036/1063009/index.html）（CC BY 4.0）
  - 宝塚市「宝塚市統計書（令和7年版）」を加工して作成
- 出典：国土交通省国土数値情報ダウンロードサイト（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-L01-2025.html）
  - 「国土数値情報（地価公示データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-L01-2025.html）をもとに作成
- 出典：内閣府「選択する未来」委員会 市区町村別の経済関係データ（元の統計は経済産業省「商業統計調査」）（https://data.e-gov.go.jp/data/dataset/cao_20150109_0019）
  - 内閣府「市区町村別の経済関係データ」（経済産業省「商業統計調査」）を加工して作成
- 出典：宝塚市 記者発表資料
- 出典：防災庁ウェブサイト「防災情報のページ」（https://www.bousai.go.jp/）
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「家計調査」（総務省統計局）
  - 「家計調査 長期時系列表」（総務省統計局）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「賃金構造基本統計調査」（厚生労働省）
  - 「賃金構造基本統計調査」（厚生労働省）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「産業連関表」（総務省など10府省庁）
  - 「産業連関表」（総務省など10府省庁）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「職業安定業務統計」（厚生労働省）
  - 「職業安定業務統計」（厚生労働省）を加工して作成
- 出典：財務省ウェブサイト
  - 財務省ウェブサイトの資料を加工して作成
- 出典：財務省ウェブサイト（財務総合政策研究所『平成財政史―平成元～12年度』）
  - 財務省ウェブサイトの資料を加工して作成
- 出典：国税庁ホームページ「タックスアンサー」
  - 国税庁ホームページの資料を加工して作成
- 出典：国税庁ホームページ（住宅借入金等特別控除の資料）
  - 国税庁ホームページの資料を加工して作成
- 出典：総務省ウェブサイト
  - 総務省ウェブサイトの資料を加工して作成
- 出典：総務省ウェブサイト
  - 総務省ウェブサイトの資料を加工して作成
- 出典：厚生労働省ウェブサイト
  - 厚生労働省ウェブサイトの資料を加工して作成
- 出典：日本年金機構ホームページ
- 出典：全国健康保険協会（協会けんぽ）ホームページ
- 出典：国土交通省国土数値情報ダウンロードサイト（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html）
  - 「国土数値情報（行政区域データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html）を加工して作成
- 出典：国土交通省国土数値情報ダウンロードサイト（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A16-2020.html）
  - 「国土数値情報（人口集中地区データ）」（国土交通省）（https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-A16-2020.html）を加工して作成
- 地理院タイル（https://maps.gsi.go.jp/development/ichiran.html）
- 出典：「日本の将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/pp_zenkoku2023.asp）
  - 「日本の将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-zenkoku/j/zenkoku2023/pp_zenkoku2023.asp）を加工して作成
- 出典：国立社会保障・人口問題研究所「日本版死亡データベース」（https://www.ipss.go.jp/p-toukei/JMD/index.asp）
  - 国立社会保障・人口問題研究所「日本版死亡データベース」（https://www.ipss.go.jp/p-toukei/JMD/index.asp）を加工して作成
- 出典：「日本の地域別将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-shicyoson/j/shicyoson23/t-page.asp）
  - 「日本の地域別将来推計人口（令和5年推計）」（国立社会保障・人口問題研究所）（https://www.ipss.go.jp/pp-shicyoson/j/shicyoson23/t-page.asp）を加工して作成
- United Nations, Department of Economic and Social Affairs, Population Division (2024). World Population Prospects 2024（CC BY 3.0 IGO）
  - World Population Prospects 2024（国連経済社会局人口部）をもとに加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「人口推計」（総務省統計局）
  - 「人口推計 長期時系列データ」（総務省統計局）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「消費者物価指数」（総務省統計局）
  - 「消費者物価指数 長期時系列データ」（総務省統計局）を加工して作成
- 出典：厚生労働省「毎月勤労統計調査」、独立行政法人 労働政策研究・研修機構「早わかり グラフでみる長期労働統計」（https://www.jil.go.jp/kokunai/statistics/timeseries/html/g0401.html）
- 出典：総務省統計局ホームページ「家計調査」（https://www.stat.go.jp/data/kakei/longtime/index.html）
  - 「家計調査」（総務省統計局）（https://www.stat.go.jp/data/kakei/longtime/index.html）を加工して作成
- 出典：長野市「拠出年金額の推移」（https://www.city.nagano.nagano.jp/documents/3703/757937_1.pdf）
- 出典：文部科学省ホームページ「学制百年史」（https://www.mext.go.jp/b_menu/hakusho/html/others/detail/1317552.htm）
  - 「学制百年史」（文部科学省）をもとに作成
- 出典：国立公文書館「公文書にみる日本のあゆみ」（https://www.archives.go.jp/ayumi/）
- 出典：国立公文書館 アジア歴史資料センター「『写真週報』にみる昭和の世相」（https://jacar.go.jp/shuhou/nenpyo.html）
- 出典：国立国会図書館 電子展示会「日本国憲法の誕生」年表（https://www.ndl.go.jp/constitution/etc/history01.html）
- 出典：総務省ホームページ「西宮市における戦災の状況（兵庫県）」（https://www.soumu.go.jp/main_sosiki/daijinkanbou/sensai/situation/state/kinki_11.html）
  - 「西宮市における戦災の状況」（総務省）をもとに作成
- 出典：総務省ホームページ「指定都市一覧」（https://www.soumu.go.jp/main_sosiki/jichi_gyousei/bunken/shitei_toshi-ichiran.html）
  - 「指定都市一覧」（総務省）をもとに作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「廃置分合等情報」
  - e-Stat「廃置分合等情報」をもとに作成
- この作品は、以下の著作物を改変して利用しています。市区町別主要統計指標（推移編）、兵庫県（https://web.pref.hyogo.lg.jp/kk11/20260401cityou.html）（CC BY 4.0）
  - 兵庫県「市区町別主要統計指標（推移編）」を加工して作成
- この作品は、以下の著作物を改変して利用しています。兵庫県推計人口、兵庫県（https://web.pref.hyogo.lg.jp/kk11/jinkou-tochitoukei/suikeijinnkou.html）（CC BY 2.1 JP）
  - 兵庫県「兵庫県推計人口」を加工して作成
- 出典：兵庫県ホームページ「阪神・淡路大震災の市町被害数値（平成18年5月19日消防庁確定）」（https://web.pref.hyogo.lg.jp/kk42/pa20_000000006.html）
- 西宮市のデータ「西宮市統計書（令和7年版）」を利用しています（https://www.nishi.or.jp/shisei/tokei/tokeikankobutsu/tokeisho.html）（CC BY 2.1 JP）
  - 「西宮市統計書（令和7年版）」（西宮市）を加工して作成
- 出典：大阪市ホームページ「大阪市の国勢調査結果及び人口調査結果の推移」
  - 「大阪市の国勢調査結果及び人口調査結果の推移」（大阪市）を加工して作成
- 豊中市「豊中市統計書」（https://www.city.toyonaka.osaka.jp/joho/toukei_joho/toukeisho/tokei/index.html）（CC BY 4.0）
  - 「豊中市統計書」（豊中市）を加工して作成
- 摂津市「摂津市統計要覧」（https://www.city.settsu.osaka.jp/soshiki/soumubu/soumuka/toukeiyouran/h00_11/30521.html）（CC BY 4.0）
  - 「摂津市統計要覧」（摂津市）を加工して作成
- 出典：総務省ホームページ「地方自治制度の歴史」（https://www.soumu.go.jp/main_sosiki/jichi_gyousei/bunken/history.html）
  - 「地方自治制度の歴史」（総務省）をもとに作成
- 出典：総務省「市町村別決算状況調」（https://www.soumu.go.jp/iken/kessan_jokyo_2.html）
  - 「市町村別決算状況調」（総務省）を加工して作成
- 出典：政府統計の総合窓口(e-Stat)（https://www.e-stat.go.jp/）「地方財政状況調査」（総務省）
  - 「地方財政状況調査」（総務省）を加工して作成
- 出典：尼崎市公式ホームページ（https://www.city.amagasaki.hyogo.jp/）
- 出典：西宮市ホームページ（https://www.nishi.or.jp/）
- 出典：芦屋市ホームページ（https://www.city.ashiya.lg.jp/）
- 出典：伊丹市ホームページ「歴史」（https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html）
- 出典：川西市「川西市制70周年記念誌 川西市のあゆみ」（https://www2.city.kawanishi.hyogo.jp/kinenshi70th/）
- 出典：「神戸市統計書」（神戸市）（https://www.city.kobe.lg.jp/a47946/shise/toke/toukei/toukeisho/index.html）
  - 「神戸市統計書」（神戸市）を加工して作成
- 出典：京都市統計ポータル「推計人口 長期時系列データ」（https://www2.city.kyoto.lg.jp/sogo/toukei/Rikatsuyou/Opendata/）、CC BY 4.0
  - 京都市統計ポータル「推計人口 長期時系列データ」を加工して作成
- 出典：神戸市ホームページ（神戸港の歴史・神戸の戦災・長田区の歴史・神戸空港）（https://www.city.kobe.lg.jp/）
  - 神戸市ホームページをもとに作成
- 出典：神戸市交通局ホームページ（交通局の沿革）（https://kotsu.city.kobe.lg.jp/company/overview/enkaku/）
- 出典：京都市ホームページ（京都市のあゆみ・京都の歴史年表・交通局のあゆみ・新景観政策・右京区）（https://www.city.kyoto.lg.jp/sogo/page/0000015599.html）
- 出典：宇治市ホームページ（宇治市の歴史）（https://www.city.uji.kyoto.jp/soshiki/3/4965.html）
- 出典：亀岡市例規集・亀岡市文化資料館ホームページ（https://www.city.kameoka.kyoto.jp/reiki_int/reiki_honbun/k108RG00000001.html）
- 出典：城陽市ホームページ（城陽市の概要）（https://www.city.joyo.kyoto.jp/cmsfiles/contents/0000006/6957/Chapter_1.pdf）
- 出典：向日市ホームページ（向日市の歴史）（https://www.city.muko.kyoto.jp/site/rekishi/1303.html）
- 出典：長岡京市ホームページ（長岡京市の概要）（https://www.city.nagaokakyo.lg.jp/0000001986.html）
- 出典：八幡市ホームページ（八幡市のあゆみ・男山団地）（https://www.city.yawata.kyoto.jp/0000003903.html）
- 出典：京田辺市ホームページ（京田辺市の誕生）（https://www.city.kyotanabe.lg.jp/0000015948.html）
- 出典：大津市ホームページ（市域の変遷）（https://www.city.otsu.lg.jp/soshiki/005/1202/g/otsucity/1390612173798.html）
- 出典：奈良市ホームページ（奈良市の沿革）（https://www.city.nara.lg.jp/uploaded/attachment/150982.pdf）
- 出典：和歌山市ホームページ（和歌山市について）（https://www.city.wakayama.wakayama.jp/shisei/wakayama/index.html）
- 出典：熊本市ホームページ（熊本市の市勢あらましと市域変遷）（https://www.city.kumamoto.jp/kiji00361083/3_61083_up_2nj4kr2p.pdf）
- 出典：大津町ホームページ（大津町のあゆみ）（https://www.town.ozu.kumamoto.jp/page/2092.html）
- 出典：菊陽町ホームページ（菊陽町の概要・半導体企業の進出による変化）（https://www.town.kikuyo.lg.jp/kiji003757/index.html）
- 出典：合志市ホームページ（合志市の概要）（https://www.city.koshi.lg.jp/kiji0039632/3_9632_9_44_3662_11921_up_NXX0LYDE.pdf）
- 出典：水戸市ホームページ（水戸市の誕生・市町村合併の変遷）（https://www.city.mito.lg.jp/site/education/3912.html）
- 出典：宇都宮市ホームページ（宇都宮の歩み）（https://www.city.utsunomiya.lg.jp/shisei/gaiyo/aramashi/1007463.html）
- 出典：前橋市ホームページ（前橋市の歴史）（https://www.city.maebashi.gunma.jp/soshiki/seisaku/kohobrand/gyomu/3/2/3777.html）
- 出典：さいたま市ホームページ（市の歴史）（https://www.city.saitama.lg.jp/006/012/001/007/p015749.html）
- 出典：千葉市ホームページ（千葉市の年表）（https://www.city.chiba.jp/sogoseisaku/shichokoshitsu/kohokocho/t_s_history.html）
- 出典：新宿区ホームページ（新宿区について）（https://www.city.shinjuku.lg.jp/kanko/file02_00002.html）
- 出典：江東区ホームページ（江東区のおいたち）（https://www.city.koto.lg.jp/011501/kuse/profile/shokai/5362.html）
- 出典：世田谷区ホームページ（市街地形成の沿革）（https://www.city.setagaya.lg.jp/documents/5619/251108-8-4_1.pdf）
- 出典：横浜市ホームページ（横浜市のあゆみ 略年表）（https://www.city.yokohama.lg.jp/city-info/yokohamashi/gaiyo/ayumi/chronological-table.html）
- 出典：川崎市ホームページ（川崎市の歩み・川崎区のあゆみ）（https://www.city.kawasaki.jp/170/cmsfiles/contents/0000179/179981/history/）
- 出典：相模原市ホームページ（さがみはらし プロフィール）（https://www.city.sagamihara.kanagawa.jp/kosodate/1026602/sagamiharakids/profile/1012649/1012661.html）
- 出典：福岡市ホームページ（福岡市のあゆみ・市制施行・地下鉄の概要）（https://www.city.fukuoka.lg.jp/shisei/profile/04.html）
- 出典：北九州市ホームページ（7区の紹介）（https://www.city.kitakyushu.lg.jp/category/90000752.html）
- 出典：久留米市ホームページ（久留米市の変遷）（https://www.city.kurume.fukuoka.jp/1050kurashi/2020zeikin/3100siori/files/shisei.pdf）
- 出典：札幌市ホームページ（中央区年表）（https://www.city.sapporo.jp/chuo/gaiyo/nenpyo.html）
- 出典：函館市ホームページ（函館市の概要・函館大火）（https://www.city.hakodate.hokkaido.jp/docs/2014012300506/）
- 出典：旭川市ホームページ（旭川市のあゆみ・旭川市民の日）（https://www.city.asahikawa.hokkaido.jp/700/701/summary/p008252.html）
- 出典：那覇市ホームページ（那覇市のあゆみ）（https://www.city.naha.okinawa.jp/admin/cityhall/profile/history/ayumi.html）
- 出典：沖縄市ホームページ（広報おきなわ）（https://www.city.okinawa.okinawa.jp/kouhou/H26/04/02.html）
- 出典：仙台市ホームページ（仙台市のあゆみ）（https://www.city.sendai.jp/sesakukoho/shise/gaiyo/profile/ayumi.html）
- 出典：名古屋市ホームページ（名古屋のあゆみ・略年表）（https://www.city.nagoya.jp/shisei/gaiyou/1013729/1013736.html）
- 出典：広島市ホームページ（広島市勢要覧）（https://www.city.hiroshima.lg.jp/shisei/toukei/1006109/1027849/1048203/1048226.html）
- 出典：新潟市ホームページ（新潟歴史年表）（https://www.city.niigata.lg.jp/kanko/bunka/rekishi/niigatasibunshokan/niigatarekisi/nennpyou2112.html）
- 出典：静岡市ホームページ（静岡市の歴史・区政概要）（https://www.city.shizuoka.lg.jp/s6725/s012153.html）
- 出典：浜松市ホームページ（浜松の歴史・市制記念日）（https://www.city.hamamatsu.shizuoka.jp/koho2/intro/siseiyouran/p28_29.html）
- 出典：岡山市ホームページ（沿革）（https://www.city.okayama.jp/shisei/0000020678.html）
- 出典：京都府ホームページ（山城の災害記録・学研都市のあゆみ・高速道路）（https://www.pref.kyoto.jp/yamashiro/no-nourin/saigai01.html）
- 出典：滋賀県ホームページ（「びわ湖の日」とは？）（https://www.pref.shiga.lg.jp/biwakatsu/quiz/index.html）
- 出典：沖縄県公文書館ホームページ（あの日の沖縄）（https://www.archives.pref.okinawa.jp/news/that_day/4704）
- 出典：東京都ホームページ（都政のしくみ：都と特別区）（https://www.metro.tokyo.lg.jp/tosei/tokyoto/profile/gaiyo/shikumi/shikumi08）
- 出典：気象庁ホームページ「災害をもたらした気象事例」（https://www.data.jma.go.jp/stats/data/bosai/report/index_1945.html）
  - 「災害をもたらした気象事例」（気象庁）をもとに作成
- 出典：気象庁ホームページ「過去の地震津波災害・日本付近で発生した主な被害地震」（https://www.data.jma.go.jp/eqev/data/higai/higai1996-new.html）
  - 「過去の地震津波災害・日本付近で発生した主な被害地震」（気象庁）をもとに作成
- 出典：文化庁ホームページ「日本の世界遺産一覧」（https://www.bunka.go.jp/seisaku/bunkazai/shokai/sekai_isan/ichiran/）
  - 「日本の世界遺産一覧」（文化庁）をもとに作成
- 出典：文部科学省ホームページ「JCO臨界事故の原子力損害賠償の資料」（https://www.mext.go.jp/b_menu/shingi/chousa/kaihatu/016/shiryo/__icsFiles/afieldfile/2011/04/20/1305111_5.pdf）
  - 「JCO臨界事故の原子力損害賠償の資料」（文部科学省）をもとに作成
- 出典：環境省ホームページ「平成18年版 環境白書」（https://www.env.go.jp/policy/hakusyo/h18/html/kh0601030200.html）
  - 「平成18年版 環境白書」（環境省）をもとに作成
- 出典：宮城県ホームページ（東日本大震災の概要）（https://www.pref.miyagi.jp/site/miyagifukkounotabi/overview/index.html）
- 出典：埼玉県ホームページ（埼玉県のあゆみ）（https://www.pref.saitama.lg.jp/a0206/a310/a2025_01_sousetu-02.html）
- 出典：神奈川県ホームページ（企業庁の沿革・人口の動向）（https://www.pref.kanagawa.jp/docs/yt7/top/introduction/p28663.html）
- 出典：沖縄県ホームページ（首里城の復興）（https://www.pref.okinawa.jp/machizukuri/toshi/1012859/1023581/1012890.html）
- 出典：つくば市ホームページ（筑波研究学園都市のあゆみ）（https://www.city.tsukuba.lg.jp/soshikikarasagasu/toshikeikakubutoshikeikakuka/gyomuannai/4/3/1002136.html）
- 出典：能勢町ホームページ（能勢町のあゆみ）（https://www.town.nose.osaka.jp/soshiki/soumuka/seisakusuishin/gaiyou/998.html）
- 出典：大牟田の近代化産業遺産ホームページ（三池炭鉱の年表）（https://www.miike-coalmines.jp/chronology.html）
- 出典：大阪市ホームページ「市会のあゆみ」（https://www.city.osaka.lg.jp/shikai/page/0000001377.html）
  - 「市会のあゆみ」（大阪市）をもとに作成
- 出典：吹田市公式ウェブサイト「吹田市の沿革」（https://www.city.suita.osaka.jp/shisei/1018754/1018755/1012273.html）
- 出典：池田市「沿革」（https://www.city.ikeda.osaka.jp/material/files/group/39/6ennkaku.pdf）
- 出典：高槻市「沿革」（https://www.city.takatsuki.osaka.jp/uploaded/attachment/58620.pdf）
- 出典：茨木市ホームページ「市のあゆみ」（https://www.city.ibaraki.osaka.jp/kikou/kikaku/machimiryoku/menu/ibarakicity/ayumi.html）
- 出典：箕面市ホームページ（https://www.city.minoh.lg.jp/kouhou/houdou/shiseisekou70syuunen.html）
- 出典：摂津市「摂津が歩んだ50年」（https://www.city.settsu.osaka.jp/material/files/group/27/91000556.pdf）
- 出典：島本町「第五次島本町総合計画（素案）」（https://www.town.shimamoto.lg.jp/uploaded/attachment/3694.pdf）
- 出典：大阪府ホームページ（https://www.pref.osaka.lg.jp/jumachi/senri/index.html）
- 出典：堺市ホームページ（https://www.city.sakai.lg.jp/shisei/jinken/jinken/80year/1945dekigoto.html）
- 出典：万博記念公園「大阪万博」（https://www.expo70-park.jp/cause/expo/）
- 出典：気象庁ホームページ（https://www.jma.go.jp/jma/kishou/books/saigaiji/saigaiji_201804.pdf）
  - 「災害時地震報告 平成30年6月18日大阪府北部の地震」（気象庁）をもとに作成
- 出典：三田市ホームページ（https://www.city.sanda.lg.jp/soshiki/2/gyomu/kids/135.html）
- 出典：猪名川町ホームページ「位置・沿革・地域（面積）」（https://www.town.inagawa.lg.jp/soshiki/1004/gyomu/10/894.html）
- 出典：環境再生保全機構「記録で見る大気汚染と裁判」（https://www.erca.go.jp/yobou/saiban/amagasaki/）
- 出典：神奈川県横浜市「横浜市統計ポータルサイト 長期時系列データ（人口・世帯）」（https://www.city.yokohama.lg.jp/city-info/yokohamashi/tokei-chosa/portal/jinko/choki.html）、CC BY 4.0
  - 神奈川県横浜市「横浜市統計ポータルサイト 長期時系列データ（人口・世帯）」を加工して作成
- 出典：愛知県名古屋市「名古屋市の統計（人口の推移、国勢調査の年齢別人口、普通会計決算額の長期推移、地価公示の平均価格）」（https://www.city.nagoya.jp/shisei/toukei/index.html）、CC BY 4.0
  - 愛知県名古屋市「名古屋市の統計（人口の推移、国勢調査の年齢別人口、普通会計決算額の長期推移、地価公示の平均価格）」を加工して作成
- 出典：神奈川県「神奈川県人口統計調査 人口と世帯（市区町村別）」（https://catalog.opendata.pref.kanagawa.jp/dataset?q=神奈川県人口統計調査）、CC BY 4.0
  - 神奈川県「神奈川県人口統計調査 人口と世帯（市区町村別）」を加工して作成
- 出典：神奈川県「神奈川県地価調査 市区町村別平均価格の推移表（住宅地）」（https://catalog.opendata.pref.kanagawa.jp/dataset/7ce545f8a21d06bf91c2b997c3429def）、CC BY 4.0
  - 神奈川県「神奈川県地価調査 市区町村別平均価格の推移表（住宅地）」を加工して作成
- 出典：京都府「京都府統計書 第2章 市区町村別推計人口」（https://data.bodik.jp/dataset/260002_tokeisyo0205）、CC BY 4.0
  - 京都府「京都府統計書 第2章 市区町村別推計人口」を加工して作成
- 出典：京都府長岡京市「長岡京市統計書 2-1 世帯数・人口の推移」（http://www.city.nagaokakyo.lg.jp/0000015707.html）、CC BY 4.0
  - 京都府長岡京市「長岡京市統計書 2-1 世帯数・人口の推移」を加工して作成
- 出典：沖縄県「沖縄県推計人口（長期時系列統計データ）」（https://data.bodik.jp/dataset/470007_estimatespopulation_longtermseries）、CC BY 4.0
  - 沖縄県「沖縄県推計人口（長期時系列統計データ）」を加工して作成
- 出典：沖縄県沖縄市「沖縄市統計書 人口および世帯数の推移」（https://data.bodik.jp/dataset/472115_jinkouoyobisetaisuunosuii_2022）、CC BY 4.0
  - 沖縄県沖縄市「沖縄市統計書 人口および世帯数の推移」を加工して作成
- 出典：熊本県熊本市「熊本市統計書 T02010 熊本市の人口の推移」（https://data.bodik.jp/dataset/431001_t02010）、PDL1.0
  - 熊本県熊本市「熊本市統計書 T02010 熊本市の人口の推移」を加工して作成
- 出典：和歌山県和歌山市「国勢調査-男女別、人口・世帯数の推移」（https://data.bodik.jp/dataset/302015_population_npc_02）、PDL1.0
  - 和歌山県和歌山市「国勢調査-男女別、人口・世帯数の推移」を加工して作成
- 出典：東京都新宿区「新宿区の年齢3区分別人口の推移（2015年国勢調査）」（https://catalog.data.metro.tokyo.lg.jp/dataset/t131041d0000000015）、CC BY 3.0
  - 東京都新宿区「新宿区の年齢3区分別人口の推移（2015年国勢調査）」を加工して作成
- 出典：静岡県静岡市「静岡市統計書 2-5 人口の推移」（https://www.city.shizuoka.lg.jp/s2934/s013100.html）、CC BY 4.0
  - 静岡県静岡市「静岡市統計書 2-5 人口の推移」を加工して作成
- 出典：衆議院「制定法律情報」（https://www.shugiin.go.jp/internet/itdb_housei.nsf/html/housei/menu.htm）
- 出典：環境省「全国地盤環境情報ディレクトリ」（https://www.env.go.jp/water/jiban/directory/index.html）
- 出典：福岡県「福岡県庁ホームページ」（https://www.pref.fukuoka.lg.jp/）
- 出典：静岡県「静岡県公式ホームページ」（https://www.pref.shizuoka.jp/）
- 出典：北海道旭川市「旭川市中心市街地活性化基本計画（内閣府 地方創生推進事務局のサイトに掲載）」（https://www.chisou.go.jp/tiiki/chukatu/pdf_nintei/105_asahikawa_full.pdf）
- 出典：北海道大学「北海道大学学術成果コレクション（HUSCAP）「構造不況地域における労働市場の変貌」」（https://eprints.lib.hokudai.ac.jp/dspace/bitstream/2115/88042/1/vol_28.pdf）
- 出典：株式会社地域経済活性化支援機構「ニュースリリース」（https://www.revic.co.jp/）
- 出典：三菱重工業株式会社「事業所の紹介・沿革」（https://www.mhi.com/jp/company/location）
- 出典：株式会社神戸製鋼所「歴史・あゆみ／決算説明資料」（https://www.kobelco.co.jp/about_kobelco/outline/history/）
- 出典：シャープ株式会社「ニュースリリース」（https://corporate.jp.sharp/）
- 出典：本田技研工業株式会社「ニュースリリース」（https://global.honda/jp/news/）
- 出典：日産自動車株式会社「日産自動車ニュースルーム」（https://global.nissannews.com/ja-JP/）
- 出典：トヨタ自動車九州株式会社「会社案内」（https://www.toyota-kyushu.com/）
- 出典：ニデック株式会社「ニュースリリース」（https://www.nidec.com/jp/）
- 出典：三菱電機株式会社「Our Stories（シリコンアイランドの記事）」（https://www.mitsubishielectric.co.jp/our-stories/articles/focus/silicon-island/）
- 出典：和歌山県議会「和歌山県議会 会議録」（https://www.pref.wakayama.lg.jp/gijiroku/p042248.html）
- 出典：駒澤大学（小林正人）「日本の製鉄所の資料（新日本製鐵 堺製鉄所 1981年）」（https://www.komazawa-u.ac.jp/~kobamasa/lecture/japaneco/steelplant/sns81.pdf）
- 出典：一般社団法人日本鉄鋼協会「鉄と鋼 100巻1号「製銑技術の100年」（J-STAGE）」（https://www.jstage.jst.go.jp/article/tetsutohagane/100/1/100_100_TETSU-2013-081/_html/-char/ja）
- 出典：J-STAGE（学会誌の論文）「日本の大手鉄鋼産業の再編についての論文（2025年）」（https://www.jstage.jst.go.jp/article/sisj/2025/40/2025_177/_pdf/-char/ja）

## 規約の確認待ち

規約の本文を読めていない出典。確認が済むまで生データはリポジトリに置かない。

- `us-bls`：https://www.bls.gov/developers/termsOfService.htm
- `us-fhfa-hpi`：https://www.fhfa.gov/about/fhfa-policies
- `oecd-data-explorer`：https://www.oecd.org/en/about/terms-conditions.html
- `us-nces-digest`：https://nces.ed.gov/help/
- `us-census-cps-households`：https://www.census.gov/about/policies/citation.html
- `us-census-ecommerce`：https://www.census.gov/about/policies/citation.html
- `jp-takarazuka-population-estimates`：https://www.city.takarazuka.hyogo.jp/1060687/1060729/1014984/index.html
- `jp-takarazuka-press-release`：https://www.city.takarazuka.hyogo.jp/aboutus/index.html
- `jp-ndma-website`：https://www.bousai.go.jp/notice.html
- `jp-nenkin-website`：https://www.nenkin.go.jp/
- `jp-kyoukaikenpo-website`：https://www.kyoukaikenpo.or.jp/
- `un-wpp-2024`：http://creativecommons.org/licenses/by/3.0/igo/
- `jp-national-archives-ayumi`：https://www.archives.go.jp/ayumi/
- `jp-jacar-weekly-report`：https://www.jacar.go.jp/
- `jp-amagasaki-website`：https://www.city.amagasaki.hyogo.jp/siteinfo/index.html
- `jp-itami-website`：https://www.city.itami.lg.jp/mirai/sinosyoukai/21181.html
- `jp-kobe-transport-website`：https://kotsu.city.kobe.lg.jp/
- `jp-kameoka-website`：https://www.city.kameoka.kyoto.jp/
- `jp-joyo-website`：https://www.city.joyo.kyoto.jp/
- `jp-nagaokakyo-website`：https://www.city.nagaokakyo.lg.jp/
- `jp-otsu-website`：https://www.city.otsu.lg.jp/
- `jp-wakayama-website`：https://www.city.wakayama.wakayama.jp/
- `jp-kumamoto-website`：https://www.city.kumamoto.jp/
- `jp-ozu-town-kumamoto-website`：https://www.town.ozu.kumamoto.jp/
- `jp-kikuyo-website`：https://www.town.kikuyo.lg.jp/
- `jp-koshi-website`：https://www.city.koshi.lg.jp/
- `jp-kawasaki-website`：https://www.city.kawasaki.jp/
- `jp-kurume-website`：https://www.city.kurume.fukuoka.jp/
- `jp-okinawa-city-website`：https://www.city.okinawa.okinawa.jp/
- `jp-nagoya-website`：https://www.city.nagoya.jp/
- `jp-niigata-website`：https://www.city.niigata.lg.jp/
- `jp-okayama-website`：https://www.city.okayama.jp/
- `jp-okinawa-archives`：https://www.archives.pref.okinawa.jp/
- `jp-omuta-miike-coalmines`：https://www.miike-coalmines.jp/
- `jp-erca-air-pollution-lawsuits`：https://www.erca.go.jp/yobou/saiban/amagasaki/
- `jp-shugiin-laws`：https://www.shugiin.go.jp/
- `jp-fukuoka-pref-website`：https://www.pref.fukuoka.lg.jp/
- `jp-asahikawa-city-centre-plan`：https://www.chisou.go.jp/
- `jp-hokudai-repository`：https://eprints.lib.hokudai.ac.jp/
- `jp-revic-website`：https://www.revic.co.jp/
- `jp-kobelco-website`：https://www.kobelco.co.jp/
- `jp-sharp-website`：https://corporate.jp.sharp/
- `jp-honda-newsroom`：https://global.honda/jp/
- `jp-toyota-kyushu`：https://www.toyota-kyushu.com/
- `jp-wakayama-pref-assembly`：https://www.pref.wakayama.lg.jp/
- `jp-komazawa-steelworks`：https://www.komazawa-u.ac.jp/
- `jp-jstage-tetsu-to-hagane`：https://www.jstage.jst.go.jp/
- `jp-jstage-steel-restructuring`：https://www.jstage.jst.go.jp/
