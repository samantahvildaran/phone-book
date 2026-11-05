**ارسال پیامک (یک/چند مخاطب)**

**آخرین به روز رسانی: 18 آبان 1404**

**آدرس وب سرویس**



**non-wsdlhttp://api.payamak-panel.com/post/Send.asmx**

**wsdlhttp://api.payamak-panel.com/post/Send.asmx?wsdl**

**متد SendSimpleSMS2**

**از این متد جهت ارسال پیامک به یک گیرنده استفاده می‌شود**



**پارامتر های ورودی**

**نام پارامتر	نوع پارامتر	توضیحات**

**username	String اجباری	نام کاربری شما در سامانه**

**password	String اجباری	کلمه عبور شما در سامانه**

**from	String اجباری	شماره فرستنده**

**to	String اجباری	شماره گیرنده**

**text	String اجباری	متن پیامک**

**isflash	Boolean اختیاری	تعیین می کند آیا پیامک بصورت فلش ارسال گردد یا خیر**

**مقدار بازگشتی**

**نام پارامتر	نوع پارامتر	توضیحات**

**ReturnValue	String	یک عدد: recId ارسال (مقدار یکتا برای هر ارسال موفق)**

**110- : الزام استفاده از ApiKey به جای رمز عبور**

**109- : الزام تنظیم IP مجاز برای استفاده از API**

**108- : مسدود شدن IP به دلیل تالش ناموفق استفاده ازAPI**

**۰ : نام کاربری یا رمز عبور اشتباه می باشد.**

**۲ : اعتبار کافی نمی باشد.**

**۳ : محدودیت در ارسال روزانه**

**۴ : محدودیت در حجم ارسال**

**۵ : شماره فرستنده معتبر نمی باشد.**

**۶ : سامانه در حال بروزرسانی می باشد.**

**۷ : متن حاوی کلمه فیلتر شده می باشد.**

**۹ : ارسال از خطوط عمومی از طریق وب سرویس امکان پذیر نمی باشد.**

**۱۰ : کاربر مورد نظر فعال نمی باشد.**

**۱۱ : ارسال نشده**

**۱۲ : مدارک کاربر کامل نمی باشد.**

**۱۴: متن حاوی لینک می باشد.**

**۱۵: ارسال به بیش از 1 شماره همراه بدون درج "لغو11" ممکن نیست.**

**۱۶: شماره گیرنده ای یافت نشد**

**۱۷: متن پیامک خالی می باشد**

**۱۸: شماره گیرنده نامعتبر است**

**35 : در REST به معنای وجود شماره در لیست سیاه مخاربرات می‌باشد.**

**URL ارسال پیامک متد SendSimpleSMS2:**



**api.payamak-panel.com/post/Send.asmx/SendSimpleSMS2?username=\&password=\&to=\&from=\&text=\&isflash=**



**SendSimpleSMS2**

**وب‌سرویس RESTوب‌سرویس SOAP**

**PHP**

**کد ورودیخروجی**

**//GitHub نمونه کدهای**

**$username = 'username';**

**$password = 'password';**

**$api = new MelipayamakApi($username,$password);**

**$sms = $api->sms();**

**$to = '09123456789';**

**$from = '5000...';**

**$text = 'تست وب سرویس ملی پیامک';**

**$response = $sms->send($to,$from,$text);**



**//بدون نیاز به پکیج گیت هاب Procedural PHP نمونه کدهای** 

**$data=array('username' =>"", 'password'=>"", 'to' =>"0912...,0912...", 'from' => "", "text" =>"تست");**

**$post\_data = http\_build\_query($data);**

**$handle = curl\_init('https://rest.payamak-panel.com/api/SendSMS/SendSMS');**

**curl\_setopt($handle, CURLOPT\_HTTPHEADER, array(**

&#x20;   **'content-type' => 'application/x-www-form-urlencoded'**

**));**

**curl\_setopt($handle, CURLOPT\_RETURNTRANSFER, true);**

**curl\_setopt($handle, CURLOPT\_SSL\_VERIFYHOST, false);**

**curl\_setopt($handle, CURLOPT\_SSL\_VERIFYPEER, false);**

**curl\_setopt($handle, CURLOPT\_POST, true);**

**curl\_setopt($handle, CURLOPT\_POSTFIELDS, $post\_data);**

**$response = curl\_exec($handle);**

**var\_dump($response);


پنل پیامکی**

&#x20;

**قیمت پنل پیامکی**

&#x20;

**گیت هاب**

&#x20;

**افزونه‌های پیامکی**

&#x20;

**کنسول (REST API)**

&#x20;

**پیامک پترن خدماتی**

**سفارش آنلاینورود**

**ارسال پیامک (یک یا چند مخاطب)**

**آخرین به روز رسانی: 18 آبان 1404**

**آدرس وب‌سرویس**



**non-wsdlhttp://api.payamak-panel.com/post/Send.asmx**

**wsdlhttp://api.payamak-panel.com/post/Send.asmx?wsdl**

**متد SendSimpleSMS**

**از این متد جهت ارسال پیامک به یک یا چند گیرنده مورد استفاده قرار می گیرد. محدودیت ۱۰۰ عددی در هر بسته ارسال**



**پارامتر های ورودی**

**نام پارامتر	نوع پارامتر	توضیحات**

**username	String	نام کاربری شما در سامانه**

**password	String	کلمه عبور شما در سامانه**

**from	String	شماره فرستنده**

**to	String\[]	آرایه ای از رشته حروف است که هر خانه آرایه شامل یک شماره موبایل می باشد، حداکثر ۱۰۰ شماره در هر بار فراخوانی**

**text	String	متن پیامک**

**isflash	boolean	تعیین می کند آیا پیامک بصورت فلش ارسال گردد یا خیر**

**مقدار بازگشتی**

**نام پارامتر	نوع پارامتر	توضیحات**

**ReturnValue	String\[]	یک عدد: recId ارسال**

**110- : الزام استفاده از ApiKey به جای رمز عبور**

**109- : الزام تنظیم IP مجاز برای استفاده از API**

**108- : مسدود شدن IP به دلیل تالش ناموفق استفاده ازAPI**

**۰ : نام کاربری یا رمز عبور اشتباه می باشد.**

**۱ : درخواست با موفقیت انجام شد.**

**۲ : اعتبار کافی نمی باشد.**

**۳ : محدودیت در ارسال روزانه**

**۴ : محدودیت در حجم ارسال**

**۵ : شماره فرستنده معتبر نمی باشد.**

**۶ : سامانه در حال بروزرسانی می باشد.**

**۷ : متن حاوی کلمه فیلتر شده می باشد.**

**۹ : ارسال از خطوط عمومی از طریق وب سرویس امکان پذیر نمی باشد.**

**۱۰ : کاربر مورد نظر فعال نمی باشد.**

**۱۱ : ارسال نشده**

**۱۲ : مدارک کاربر کامل نمی باشد.**

**۱۴: متن حاوی لینک می باشد**

**۱۵: ارسال به بیش از 1 شماره همراه بدون درج "لغو11" ممکن نیست.**

**۱۶: شماره گیرنده ای یافت نشد**

**۱۷: متن پیامک خالی می باشد**

**۱۸: شماره گیرنده نامعتبر است**

**ارسال پیامک از طریق URL :**

**api.payamak-panel.com/post/Send.asmx/SendSimpleSMS?username=\&password=\&to=\&from=\&text=\&isflash=**



**SendSimpleSMS**

**PHP**

**کد ورودیخروجی**

**//GitHub نمونه کدهای**

**$username = 'username';**

**$password = 'password';**

**$api = new MelipayamakApi($username,$password);**

**$sms = $api->sms('soap');**

**$to = '09123456789';**

**$from = '5000...';**

**$text = 'تست وب سرویس ملی پیامک';**

**$isFlash = false;**

**$smsRest->send($to,$from,$text,$isFlash);**



**//بدون نیاز به پکیج گیت هاب Procedural PHP نمونه کدهای** 

**ini\_set("soap.wsdl\_cache\_enabled",0);**

**$sms = new SoapClient("http://api.payamak-panel.com/post/Send.asmx?wsdl",array("encoding"=>"UTF-8"));**

**$data = array("username"=>"" ,**

**"password"=>"",**

**"to"=>array(""),**

**"from"=>"",**

**"text"=>"",**

**"isflash"=>false);**

**$result = $sms->SendSimpleSMS($data)->SendSimpleSMSResult;**

**تمامی حقوق مادی و معنوی این وب‌سایت متعلق به ملی پیامک است و هر گونه کپی‌برداری پیگرد قانونی دارد.دریافت وضعیت ارسال (وضعیت دلیوری)**

**آخرین به روز رسانی: 18 آبان 1404**

**آدرس وب سرویس**



**non-wsdlhttp://api.payamak-panel.com/post/Send.asmx**

**wsdlhttp://api.payamak-panel.com/post/Send.asmx?wsdl**

**متد GetDeliveries**

**این متد جهت دریافت وضعیت تحویل (دلیوری) پیامک ارسال شده کاربرد دارد.**



**پارامتر های ورودی**

**نام پارامتر	نوع پارامتر	توضیحات**

**recIds	\[]long اجباری (soap)**

**برای استفاده در REST**

**پارامتر recId و از نوع long**



**کدهای مربوط به خروجی تابع ارسال**

**username	string اجباری	نام کاربری مربوط به حساب شما در سامانه**

**password	string اجباری	رمز عبور مربوط به حساب شما در سامانه**

**مقدار بازگشتی**

**نام پارامتر	نوع پارامتر	توضیحات**

**ReturnValue	\[]Int	عدم پاسخ (null): غیر فعال بودن دسترسی گزارش تحویل برای کاربر**

**110- : الزام استفاده از ApiKey به جای رمز عبور**

**109- : الزام تنظیم IP مجاز برای استفاده از API**

**108- : مسدود شدن IP به دلیل تالش ناموفق استفاده ازAPI**

**1- : ارسال نشده**

**-2: ارسال بیش از 100کد یکتا در فراخوانی**

**3-: نام کاربری یا رمز عبور اشتباه است**

**-10: بروز خطا در دریافت گزارش تحویل**

**۰ : ارسال شده به مخابرات**

**۱ : رسیده به گوشی**

**۲ : نرسیده به گوشی**

**۳ : خطای مخابراتی**

**۵ : خطای نامشخص**

**۸ : رسیده به مخابرات**

**۱۶: نرسیده به مخابرات**

**35: لیست سیاه**

**۱۰۰: نامشخص**

**۲۰۰: ارسال شده**

**۳۰۰: فیلتر شده**

**۴۰۰: در لیست ارسال**

**۵۰۰: عدم پذیرش**

**دریافت وضعیت پیامک از طریق URL:**



**api.payamak-panel.com/post/Send.asmx/GetDeliveries?recIds=\&username=\&password=**



**GetDelivery**

**وب‌سرویس RESTوب‌سرویس SOAP**

**PHP**

**کد ورودیخروجی**

**//GitHub نمونه کدهای**

**$username = 'username';**

**$password = 'password';**

**$api = new MelipayamakApi($username,$password);**

**$sms = $api->sms();**

**$sms->isDelivered($recId);**



**//بدون نیاز به پکیج گیت هاب Procedural PHP نمونه کدهای** 

**$data = array('username' => "", 'password' => "",'recId' =>);**

**$post\_data = http\_build\_query($data);**

**$handle = curl\_init('https://rest.payamak-panel.com/api/SendSMS/GetDeliveries2');**

**curl\_setopt($handle, CURLOPT\_HTTPHEADER, array(**

&#x20;   **'content-type' => 'application/x-www-form-urlencoded'**

**));**

**curl\_setopt($handle, CURLOPT\_RETURNTRANSFER, true);**

**curl\_setopt($handle, CURLOPT\_SSL\_VERIFYHOST, false);**

**curl\_setopt($handle, CURLOPT\_SSL\_VERIFYPEER, false);**

**curl\_setopt($handle, CURLOPT\_POST, true);**

**curl\_setopt($handle, CURLOPT\_POSTFIELDS, $post\_data);**

**$response = curl\_exec($handle);**

**var\_dump($response);**

**تمامی حقوق مادی و معنوی این وب‌سایت متعلق به ملی پیامک است و هر گونه کپی‌برداری پیگرد قانونی دارد.**

