# Introduction:

Our Hyper-Local Shipment API empowers businesses to efficiently manage and track deliveries within localized regions, ensuring fast and reliable service tailored to the needs of their communities.

Designed for rapid delivery within short distances, the Hyper-Local Shipment API enables seamless coordination of shipments in densely populated or geographically compact areas.

The Hyper-Local Shipment API provides a robust solution for managing deliveries in urban or localized environments, optimizing routes and ensuring quick turnarounds for end-users.

With the Hyper-Local Shipment API, businesses can streamline their last-mile logistics, offering customers faster, more predictable delivery times within specific neighborhoods or local zones.

![][image1]

1. # **Authentication**

Use this authentication api to generate the token for the external users. Use this token in the header of all the apis. If the token expires. You need to generate it again with the same credentials. To generate the token you need to create an external user from the shiprocket panel.

Here is the URL to add external users : [https://app.shiprocket.in/seller/settings/additional-settings/api-users](https://app.shiprocket.in/seller/settings/additional-settings/api-users)

Once you create an external User, use the external user email and password to generate the token with the below endpoints.

**Note :: The token is valid for 10 days, post which you will have to regenerate the token.**

End Point : https://apiv2.shiprocket.in/v1/external/auth/login

Method : POST

### **Sample Curl Request**

    curl 	\--location 'https://apiv2.shiprocket.in/v1/external/auth/login' \\

\--header 'Content-Type: application/json' \\  
\--data-raw '{  
 "email": "\<External User email\>",  
 "password": "\<External user password\>"  
}'

### **Request Headers**

- ### `Content-Type`: `application/json`

### **Request Parameters**

| Name     | Data type | Description       | Required |
| :------- | :-------- | :---------------- | :------- |
| email    | _String_  | API user email    | Yes      |
| password | _String_  | API user password | Yes      |

### **Example Success Response**

{  
 "company_id": \<Shiprocket Company ID\>,  
 "created_at": "2024-08-09 10:53:36",  
 "email": "\<External User email id\>",  
 "first_name": "dummy first name",  
 "id": dummy_id,  
 "last_name": “dummy Last Name",  
 "token": "\<External API Token\>"  
}

### **Response Parameters**

| Name       | Data type | Description                                                              |
| :--------- | :-------- | :----------------------------------------------------------------------- |
| company_id | _Integer_ | Shiprocket Company ID                                                    |
| created_at | _String_  | User Created date                                                        |
| email      | _String_  | Login User Email address                                                 |
| first_name | _String_  | Login user First Name                                                    |
| id         | _integer_ | ID of the user                                                           |
| last_name  | _String_  | Login user Last Name                                                     |
| token      | _String_  | Unique access token which you need to use in all the apis to communicate |

#

2. # Serviceability

This API endpoint is used to check the serviceability of a courier based on specific shipping details, such as Delivery and pickup postcodes, Latitude , Longitude, and other parameters. It returns a list of available courier services along with their respective rates.

**Note : Geo Coordinate is mandatory to get the serviceable couriers for Hyperlocal shipments.**

End Point : [https://apiv2.shiprocket.in/v1/external/courier/serviceability](https://apiv2.shiprocket.in/v1/external/courier/serviceability)

Method : GET

### **Sample Curl Request**

curl \--location  
'https://apiv2.shiprocket.in/v1/external/courier/serviceability?delivery\_postcode=122002\&pickup\_postcode=122008\&is\_new\_hyperlocal=1\&lat\_from=28.509223937988\&long\_from=77.067848205566\&lat\_to=28.50724220275879\&long\_to=77.06745147705078' \\  
\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}'

Note: For SPMD (Single Pickup Multiple Drops) Serviceability

Changes in the serviceability: add comma( , ) separated lat_to and long_to (as per the numbers of drops ) in the URL parameter.

**Sample SPMD CURL Request**

curl \--location

'https://apiv2.shiprocket.in/v1/external/courier/serviceability?delivery\_postcode=122002\&pickup\_postcode=122008\&is\_new\_hyperlocal=1\&lat\_from=28.509223937988\&long\_from=77.067848205566\&lat\_to=*28.50724220275879,28.50723449934\&lat\_to=77.06745147705078,77.10745147705078*' \\

\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}'

### **Request Headers**

- `Content-Type` : `application/json`
- `Authorization` : `Bearer {{token}}`
  - Replace `{{token}}` with the actual bearer token received after authentication.

**Request Parameters**

The following request parameters must be included in the request URL:

| Parameter         | Type      | Description                                                                               | Required                  |
| :---------------- | :-------- | :---------------------------------------------------------------------------------------- | :------------------------ |
| pickup_postcode   | _string_  | The postal code where the shipment will be picked up. (Warehouse Postal Codes) 122001     | Yes                       |
| lat_from          | _float_   | Pickup Latitude. Mandatory in case of Hyper local shipments                               | Yes                       |
| long_from         | _float_   | Pickup Longitude. Mandatory in case of Hyper local shipments                              | Yes                       |
| delivery_postcode | _string_  | The postal code where the shipment will be delivered (Customer Postal Codes) 122001       | Yes                       |
| lat_to            | _float_   | Delivery Latitude. Mandatory in case of Hyper local shipments                             | Yes                       |
| long_to           | _float_   | Delivery Longitude. Mandatory in case of Hyper local shipments                            | Yes                       |
| is_new_hyperlocal | _integer_ | Indicates whether the service is a new hyperlocal (1 for yes). This is mandatory to send. | Yes                       |
| mode_of_transport | _integer_ | Indicates mode_of_transport: 2/3/4                                                        | In case of 3 or 4 Wheeler |

### **Example Success Response**

{  
 "status": true,  
 "data": \[{  
 "courier_name": "Shiprocket Quick",  
 "rates": 345.3,  
 "distance": 3.5,  
 }\]  
}

### **Response Parameters**

| Field        | Type      | Description                                                         |
| :----------- | :-------- | :------------------------------------------------------------------ |
| status       | _boolean_ | Indicates whether the request was successful (true) or not (false). |
| data         | _array_   | An array of available courier options.                              |
| courier_name | _string_  | Name of the available courier service.                              |
| rates        | _Float_   | Cost associated with using the courier service.                     |

#

3. # Pickup Address

This API endpoint is used to add a new pickup location to your Shiprocket account. It requires details about the pickup location, including the address, contact information, and other relevant data.

## Endpoint : https://apiv2.shiprocket.in/v1/external/settings/company/addpickup

Method : POST

### **Sample Curl Request**

curl  
\--location 'https://apiv2.shiprocket.in/v1/external/settings/company/addpickup' \\  
\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}' \\  
\--data-raw '{  
 "pickup_location": "Home",  
 "name": "Deadpool",  
 "email": "deadpool@chimichanga.com",  
 "phone": "9777777779",  
 "address": "Mutant Facility, Sector 3",  
 "address_2": "",  
 "city": "Pune",  
 "state": "Maharshtra",  
 "country": "India",  
 "pin_code": "110022",  
 "lat" : "28.509223937988",  
 "long": "77.067848205566",  
 "is_hyperlocal": 1,  
}'

### **Request Headers**

- `Content-Type` : `application/json`
- `Authorization` : `Bearer {{token}}`
  - Replace `{{token}}` with the actual bearer token received after authentication.

### **Request Parameters**

The request body should be sent in JSON format and must contain the following fields:

| Field           | Type     | Description                                                            | Required |
| :-------------- | :------- | :--------------------------------------------------------------------- | :------- |
| pickup_location | _string_ | The name of the pickup location (e.g., "Home").                        | Yes      |
| name            | _string_ | The name of the contact person at the pickup location.                 | Yes      |
| email           | _string_ | The email address of the contact person.                               | Yes      |
| phone           | _string_ | The phone number of the contact person.                                | Yes      |
| address         | _string_ | The primary address of the pickup location. **Minimum 10 characters.** | Yes      |
| address_2       | _string_ | Additional address details (optional).                                 | No       |
| city            | _string_ | The city where the pickup location is located.                         | Yes      |
| state           | _string_ | The state where the pickup location is located.                        | Yes      |
| country         | _string_ | The country where the pickup location is located.                      | Yes      |
| pin_code        | _string_ | The postal code of the pickup location.                                | Yes      |
| lat             | _float_  | Pickup Latitude. Mandatory in case of Hyper local shipments            | Yes      |
| long            | _float_  | Pickup Longitude. Mandatory in case of Hyper local shipments           | Yes      |

### **Example Success Response**

{  
"success": true,  
 "company_name": "ShiprocketTest",  
 "full_name": "API",  
 "pickup_id": 1856901,  
 "address": {  
 "company_id": 25149,  
 "pickup_code": "TESTADI",  
 "address": "Mutant Facility, Sector 3",  
 "address_2": "",  
 "address_type": null,  
 "city": "South West Delhi",  
 "state": "Maharshtra",  
 "country": "India",  
 "gstin": null,  
 "pin_code": "110022",  
 "phone": "9777777779",  
 "email": "deadpool@chimichanga.com",  
 "name": "Deadpool",  
 "alternate_phone": null,  
 "lat": "28.509223937988",  
 "long": "77.067848205566",  
 "status": 1,  
 "phone_verified": 0,  
 "rto_address_id": 1468067,  
 "extra_info": "{\\"source\\":3}",  
 "updated_at": "2021-10-12 11:51:48",  
 "created_at": "2021-10-12 11:51:48",  
 "id": 1856901  
 }  
}

### **Response Parameters**

| Field           | Type      | Description                                                               |
| --------------- | --------- | :------------------------------------------------------------------------ |
| company_id      | _integer_ | The unique ID of the company.                                             |
| pickup_code     | _string_  | The code assigned to the pickup location.                                 |
| address         | _string_  | The primary address of the pickup location.                               |
| address_2       | _string_  | Additional address details.                                               |
| address_type    | _string_  | Type of the address (e.g., residential, commercial).                      |
| city            | _string_  | The city where the pickup location is located.                            |
| state           | _string_  | The state where the pickup location is located.                           |
| country         | _string_  | The country where the pickup location is located.                         |
| gstin           | _string_  | The GSTIN (Goods and Services Tax Identification Number), if applicable.  |
| pin_code        | _string_  | The postal code of the pickup location.                                   |
| phone           | _string_  | The phone number associated with the pickup location.                     |
| email           | _string_  | The email address associated with the pickup location.                    |
| name            | _string_  | The name of the contact person.                                           |
| alternate_phone | _string_  | Alternate phone number (if any).                                          |
| lat             | _string_  | Latitude of the pickup location (if available).                           |
| long            | _string_  | Longitude of the pickup location (if available).                          |
| status          | _integer_ | The status of the pickup location (e.g., active, inactive).               |
| phone_verified  | _integer_ | Indicates if the phone number is verified (0 for no, 1 for yes).          |
| rto_address_id  | _integer_ | The ID associated with the Return To Origin (RTO) address, if applicable. |
| extra_info      | _string_  | Additional information about the pickup location.                         |
| updated_at      | _string_  | The timestamp when the pickup location was last updated.                  |
| created_at      | _string_  | The timestamp when the pickup location was created.                       |
| id              | _integer_ | The unique ID assigned to the pickup location.                            |

#

4. # Create Order

This API endpoint is used to create an ad-hoc order in the Shiprocket system. It allows you to specify billing and shipping details, order items, payment method, and other related details for the order. The order is then added to the Shiprocket platform, where it can be processed for shipment.

## Endpoint : [https://apiv2.shiprocket.in/v1/external/orders/create/adhoc](https://apiv2.shiprocket.in/v1/external/orders/create/adhoc)

## Method : POST

### **Sample Curl Request**

curl  
\--location 'https://apiv2.shiprocket.in/v1/external/orders/create/adhoc' \\  
\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}' \\  
\--data-raw '{  
 "order_id": "224-447",  
 "order_date": "2019-07-24 11:11",  
 "pickup_location": "TESTADI",  
 "billing_customer_name": "Naruto",  
 "billing_last_name": "Uzumaki",  
 "billing_address": "House 221B, Leaf Village",  
 "billing_address_2": "Near Hokage House",  
 "billing_city": "New Delhi",  
 "billing_pincode": "110002",  
 "billing_state": "Delhi",  
 "billing_country": "India",  
 "billing_email": "naruto@uzumaki.com",  
 "billing_phone": "9876543210",  
 "shipping_is_billing": true,  
 "order_items": \[{  
 "name": "Kunai",  
 "category_name": "Food",  
 "sku": "chakra123",  
 "units": 10,  
 "selling_price": "900",  
 "hsn": 441122  
 }\],  
 "payment_method": "Prepaid",  
 "length": 10,  
 "breadth": 15,  
 "height": 20,  
 "weight": 2.5,  
 "sub_total" : 9000,  
 "collect_shipping_fees": false,  
 "shipping_method" : "HL",  
 "latitude" : "28.509223937988",  
 "longitude"’ : "77.067848205566",  
 “pickup_otp” :”1234”,  
 “drop_otp”: “5678”,  
 “rto_otp”: “9123”  
 “expected_edd”: “20”  
}'

### **Request Headers**

- `Content-Type` : `application/json`
- `Authorization` : `Bearer {{token}}`
  - Replace `{{token}}` with the actual bearer token received after authentication.

### **Request Parameters**

The request body should be sent in JSON format and must contain the following fields:

| Field                  | Type      | Description                                                                                                                                                                                                                        | Required        |
| :--------------------- | :-------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------- |
| order_id               | _string_  | The unique identifier for the order.                                                                                                                                                                                               | Yes             |
| order_date             | _string_  | The date and time when the order was placed, in YYYY-MM-DD HH:MM format.                                                                                                                                                           | Yes             |
| pickup_location        | _string_  | The location from where the order will be picked up. This is what you get from the add pickup location api.                                                                                                                        | Yes             |
| billing_customer_name  | _string_  | The first name of the billing customer.                                                                                                                                                                                            | Yes             |
| billing_last_name      | _string_  | The last name of the billing customer.                                                                                                                                                                                             | No              |
| billing_address        | _string_  | The primary address of the billing customer.                                                                                                                                                                                       | Yes             |
| billing_address_2      | _string_  | Additional address details for the billing customer.                                                                                                                                                                               | No              |
| billing_city           | _string_  | The city of the billing customer.                                                                                                                                                                                                  | Yes             |
| billing_pincode        | _string_  | The postal code of the billing customer.                                                                                                                                                                                           | Yes             |
| billing_state          | _string_  | The state of the billing customer.                                                                                                                                                                                                 | Yes             |
| billing_country        | _string_  | The country of the billing customer.                                                                                                                                                                                               | Yes             |
| billing_email          | _string_  | The email address of the billing customer.                                                                                                                                                                                         | No              |
| billing_phone          | _string_  | The phone number of the billing customer.                                                                                                                                                                                          | Yes             |
| latitude               | _float_   | Delivery Longitude. Mandatory in case of Hyper local shipments                                                                                                                                                                     | Yes             |
| longitude              | _float_   | Delivery Longitude. Mandatory in case of Hyper local shipments                                                                                                                                                                     | Yes             |
| shipping_is_billing    | _boolean_ | Indicates if the shipping address is the same as the billing address.                                                                                                                                                              | Yes             |
| shipping_customer_name | string    | The first name of the shipping customer (if different from billing).                                                                                                                                                               | Conditional Yes |
| shipping_last_name     | string    | The last name of the shipping customer (if different from billing).                                                                                                                                                                | Conditional Yes |
| shipping_address       | string    | The primary address of the shipping customer (if different from billing).                                                                                                                                                          | Conditional Yes |
| shipping_address_2     | string    | Additional address details for the shipping customer.                                                                                                                                                                              | Conditional Yes |
| shipping_city          | string    | The city of the shipping customer (if different from billing).                                                                                                                                                                     | Conditional Yes |
| shipping_pincode       | string    | The postal code of the shipping customer (if different from billing).                                                                                                                                                              | Conditional Yes |
| shipping_country       | string    | The country of the shipping customer (if different from billing).                                                                                                                                                                  | Conditional Yes |
| shipping_state         | string    | The state of the shipping customer (if different from billing).                                                                                                                                                                    | Conditional Yes |
| shipping_email         | string    | The email address of the shipping customer (if different from billing).                                                                                                                                                            | Conditional Yes |
| shipping_phone         | string    | The phone number of the shipping customer (if different from billing).                                                                                                                                                             | Conditional Yes |
| order_items            | _array_   | An array of items in the order. Each item should have the fields: name, sku, units, selling_price, hsn, [**category_name\*\***](#**-notes:-category-name-under-order_items-is-mandatory-and-values-should-be-from-the-below-list). | Yes             |
| payment_method         | _string_  | The payment method used for the order (e.g., Prepaid). HL is supporting only Prepaid / cod for now. _In case of COD **sub_total** would not be greater than Rs. 2000\._                                                            | Yes             |
| sub_total              | _integer_ | The subtotal amount for the order, before any additional charges.                                                                                                                                                                  | Yes             |
| length                 | _float_   | The length of the package in centimeters.                                                                                                                                                                                          | Yes             |
| breadth                | _float_   | The width of the package in centimeters.                                                                                                                                                                                           | Yes             |
| height                 | _float_   | The height of the package in centimeters.                                                                                                                                                                                          | Yes             |
| weight                 | _float_   | The weight of the package in kilograms.                                                                                                                                                                                            | Yes             |
| shipping_method        | _string_  | Shipping method use HL in case of Hyper local shipments                                                                                                                                                                            | Yes             |
| drop_otp               | _int_     | Drop OTP on the rider app to verify the OTP. It should be only **4 digit** value                                                                                                                                                   | No              |
| rto_otp                | _int_     | RTO OTP on the rider app to verify the OTP. It should be only **4 digit** value                                                                                                                                                    | No              |
| search_rider_for       | int       | The duration or interval before actively searching for a rider. It should be in sec. Max value is **1800** seconds                                                                                                                 | No              |
| collect_shipping_fees  | _boolean_ | Freight value to be collected from the buyer during delivery.                                                                                                                                                                      | No              |
| is_insurance_opt       | _boolean_ | Secure your shipment. [TnC](https://sr-cdn-1.shiprocket.in/pdf/SR-Hyperlocal.pdf%20)                                                                                                                                               | No              |
| pickup_otp             | _int_     | Pickup OTP on the rider app to verify the OTP. It should be only **4 digit** value                                                                                                                                                 | No              |
| surge_type             | _String_  | This is Surge Type , eg, Rain / Festive / Etc                                                                                                                                                                                      | No              |
| surge_fees             | _Float_   | This will be the fees. Its in float                                                                                                                                                                                                | No              |

### **Example Success Response**

{  
 "order_id": 16161616,  
 "shipment_id": 15151515,  
 "status": "NEW",  
 "status_code": 1  
}

### **Response Parameters**

The API response will be in JSON format and may contain the following fields:

| Field       | Type    | Description                                                           |
| :---------- | :------ | :-------------------------------------------------------------------- |
| order_id    | integer | The unique identifier for the order created in the Shiprocket system. |
| shipment_id | integer | The unique identifier for the shipment associated with the order.     |
| status      | string  | The status of the order (e.g., NEW).                                  |
| status_code | integer | A numeric code representing the status of the order.                  |

### \*\* Notes: Category name under order_items is **MANDATORY** and values should be from the below list {#\*\*-notes:-category-name-under-order_items-is-mandatory-and-values-should-be-from-the-below-list}

- Electronics
- Clothes
- Medicines
- Food
- Documents
- Groceries
- Others

### **To Create SPMD Orders (Single Pickup Multiple Drops)**

Only need to add a key in the request **‘quick_drop_addresses’** in the order create API shared above

"**quick_drop_addresses**": \[  
 {  
 "address": "Test Street, Test Apartment",  
 "address_2": "Gurugram, Haryana \- 122018",  
 "city": "Gurugram",  
 "country": "India",  
 "first_name": "Vineet",  
 "last_name": "",  
 "latitude": "28.4254646",  
 "longitude": "77.0416942",  
 "merchant_order_id": 7035878526029415077, //unique number  
 "phone": "7838807697",  
 "pincode": "122018",  
 "state": "Haryana"  
 },  
 {  
 "address": "Test Street, Test Apartment",  
 "address_2": "Gurugram, Haryana \- 122018",  
 "city": "Gurugram",  
 "country": "India",  
 "first_name": "Abhishek",  
 "last_name": "Mahato",  
 "latitude": "28.4895228",  
 "longitude": "77.0948903",  
 "merchant_order_id": 2503123599390622561, //unique number  
 "phone": "7098822766",  
 "pincode": "122002",  
 "state": "Haryana"  
 }  
 \],

# Note : In the create order api you can pass either pickup_location or you can pass pickup_address object. Below is the payload you can pass in the request of the create order API.

"pickup_address": {  
 "pickup_location": "**Office**",  
 "city": "**Gurugram**",  
 "state": "**Haryana**",  
 "country": "**India**",  
 "pin_code": "**122022**",  
 "address": "**Plot no \- 419 Shiprocket**",  
 "address_2": "**Phase II, Udyog Vihar, Sector 20**",  
 "name": "**Warehouse Name**",  
 "email":"**deym@dayum.com**",  
 "lat": **29.508813858032**,  
 "long": **78.089752197266**,  
 "phone": "**8700359115**"  
 }

5. # Assignment

This API endpoint is used to assign the request to the courier. Once the request is processed, the system will assign an AWB number to the shipment, which can be used for tracking the delivery.

## Endpoint : [https://apiv2.shiprocket.in/v1/external/courier/assign/awb](https://apiv2.shiprocket.in/v1/external/courier/assign/awb)

## Method : POST

### **Sample Curl Request**

curl \--location 'https://apiv2.shiprocket.in/v1/external/courier/assign/awb' \\  
\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}' \\  
\--data '{  
 **"shipment_id": "16090281",**  
 **"future_pickup_scheduled": "2025-05-09 08:23:12",**  
 **"vehicle_type": "3/4” (default is 2),**  
 "courier_id": ""  
}'

### **Request Headers**

- `Content-Type` : `application/json`
- `Authorization` : `Bearer {{token}}`
  - Replace `{{token}}` with the actual bearer token received after authentication.

### **Request Parameters**

The request body should be sent in JSON format and must contain the following fields:

| Field                   | Type    | Description                                                                                                                                               | Required                  |
| :---------------------- | :------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------ |
| shipment_id             | string  | The unique identifier for the shipment to which the AWB is to be assigned.                                                                                | Yes                       |
| future_pickup_scheduled | string  | If assignment is planned **within the next 48 hours** from the current time. If the field is empty or null, pickup will be scheduled at the current time. | No                        |
| courier_id              | string  | The unique identifier for the courier service that will handle the shipment.                                                                              | No                        |
| vehicle_type            | integer | Indicates mode_of_transport: 2/3/4                                                                                                                        | In case of 3 or 4 Wheeler |

### **Validation Error Messages of Assignment API**

- ### If the Shipment ID is not provided in the payload, the following error message will be returned

  {  
   "status_code": 422,  
   "message": "Required field missing",  
   "errors": {  
   "shipment_id": \[  
   "The shipment ID field is required when Order ID is not present."  
   \],  
   "order_id": \[  
   "The Order ID field is required when Shipment ID is not present."  
   \]  
   }  
  }

- This error occurs when no courier is serviceable, either because the distance exceeds the hyperlocal limit or the courier service is deactivated on your account  
  {  
   "status_code": 400,  
   "message": "No Couriers Serviceable Right Now"  
  }

- If you attempt to assign a shipment that is not in the "new" status (e.g., it is already in "searching for rider" or a higher status), you will receive this error message:  
  {  
   "status_code": 500,  
   "message": "Invalid Status for Hyperlocal Soft Assignment"
  }

- The courier_id field is optional for hyperlocal shipments. If passed, you will receive the following error:  
  {  
   "status_code": 500,  
   "message": "Try Assigning Courier via Shiprocket Quick"  
  }

- If your wallet balance is too low, you will receive the following error message:

  {  
   "status_code": 350,  
   "message": "Please recharge your ShipRocket wallet. The minimum required balance is Rs ?",  
   "awb_assign_status": 0,  
   "response": {  
   "data": {  
   "courier_id": "",  
   "awb_assign_error": "Please recharge your ShipRocket wallet. The minimum required balance is Rs ?"  
   }  
   }  
  }

- If you try to assign an AWB using a non-external user token, you will receive this error:  
  {  
   "status_code": 403,  
   "status": "Failed",  
   "message": "Unauthorized. You don't have permission to perform this action.",  
   "errors": {}  
  }

- If the Shipment ID provided is invalid, the following error will be returned:  
  {  
   "status_code": 404,  
   "status": "Failed",  
   "message": "Shipment not found",  
   "errors": {}  
  }

### **Example Success Response**

{  
 "success": true,  
 "message": "We are processing your request"  
}

### **Response Parameters**

The API response will be in JSON format and may contain the following fields:

| Field   | Type    | Description                                                                              |
| :------ | :------ | :--------------------------------------------------------------------------------------- |
| success | boolean | Indicates whether the request was successful (true or false).                            |
| message | string  | A message describing the result of the request (e.g., "We are processing your request"). |

6. # Webhooks

Shiprocket allows you to set up a webhook to receive real-time tracking updates for your orders. Once configured, Shiprocket will automatically send a POST request to your specified callback URL whenever a new tracking event occurs for an order.

### **Setup Instructions**

1. **Log in to your Shiprocket account.**
2. **Navigate to** `Settings > API > Webhooks`.
3. **Add the webhook URL.**
4. **Enable the toggle** to activate the webhook.
5. **Add the security token** (optional, but recommended for enhanced security).

### **Important Considerations:**

- **Webhook URL Restrictions**: Avoid using the following keywords in your webhook URL: `shiprocket`, `kartrocket`, `sr,localhost`, or `kr`.
- **Security Token**: The security token to be used is `x-api-key`. This token is optional but recommended.
- **Response Code**: The webhook URL should be configured to return an HTTP status code `200` in response to the POST request sent by Shiprocket.

### **Webhook Specifications**

- **Method**: `POST`
- **Content-Type**: `application/json`
- **Security Token**: `x-api-key` (optional)

### **Sample Request Body**

When a new tracking event occurs, Shiprocket will send a POST request to your configured webhook URL with a JSON payload. Here’s an example of what the request body might look like:

{  
 "awb": "1724150150",  
 "courier_name": "Borzo",  
 "current_status": "RIDER ASSIGNED",  
 "current_status_id": 91,  
 "shipment_status": "RIDER ASSIGNED",  
 "shipment_status_id": 79,  
 "shipment_id": 2344,  
 "current_timestamp": "20 08 2024 16:06:45",  
 "order_id": "2000846032",  
 "sr_order_id": 141198,  
 "awb_assigned_date": "2024-08-20 16:06:23",  
 "pickup_scheduled_date": "2024-08-20 16:06:39",  
 "etd": "2024-08-20 17:06:39",  
 "scans": \[\],  
 "is_return": 0,  
 "channel_id": 70302,  
 "pod_status": "",  
 "pod": "Not Available",  
 "delivered_date": "",  
 "rider_data": {  
 "rider_name": "Ram",  
 "rider_contact": "913421682437",  
 "rider_lat": 28.509223937988,  
 "rider_long": 77.067848205566,  
 "vehicle_number": "",  
 }  
 "tracking_url": "https://shiprocket.co/tracking/",  
 "pickup_otp": "1234",  
 "drop_otp": "4321"  
 }

### **Headers**

- **Content-Type**: `application/json`
- **Security Token**: `x-api-key` (if provided)

### **Response**

The webhook callback URL should return an HTTP status code `200 OK` upon successfully receiving the POST request.

### **Webhooks Statuses**

Below are the order statuses you will get in the webhook.

| current_status_id |      current_status      |       State        | Shipment Status ID |       Shipment Status       |                                     Webhook                                     |
| :---------------: | :----------------------: | :----------------: | :----------------: | :-------------------------: | :-----------------------------------------------------------------------------: |
|       **1**       |         **NEW**          | **Pre-assignment** |       **8**        |        **CANCELLED**        | **Only If shipment gets cancelled post assignment or in case of no assignment** |
|      **95**       | **SEARCHING FOR RIDER**  | **Pre-assignment** |       **83**       |   **SEARCHING FOR RIDER**   |       **Yes, When assignment is called again post shipment cancellation**       |
|      **91**       |    **RIDER ASSIGNED**    |   **First Mile**   |       **79**       |     **RIDER ASSIGNED**      |                                     **Yes**                                     |
|      **34**       |    **OUT FOR PICKUP**    |   **First Mile**   |       **19**       |     **OUT FOR PICKUP**      |                       **Sometimes (Courier dependency)**                        |
|      **93**       | **RIDER REACHED PICKUP** |   **First Mile**   |       **81**       | **RIDER REACHED AT PICKUP** |                       **Sometimes (Courier dependency)**                        |
|      **51**       |      **PICKED UP**       |   **Last Mile**    |       **42**       |        **PICKED UP**        |                                     **Yes**                                     |
|      **19**       |   **OUT FOR DELIVERY**   |   **Last Mile**    |       **17**       |    **OUT FOR DELIVERY**     |                       **Sometimes (Courier dependency)**                        |
|      **94**       |  **RIDER REACHED DROP**  |   **Last Mile**    |       **82**       |   **RIDER REACHED DROP**    |                       **Sometimes (Courier dependency)**                        |
|       **7**       |      **DELIVERED**       |   **Last Mile**    |       **7**        |        **DELIVERED**        |                                     **Yes**                                     |
|      **45**       |       **RTO OFD**        |      **RTO**       |       **41**       |         **RTO OFD**         |                       **Sometimes (Courier dependency)**                        |
|      **55**       |    **RTO IN TRANSIT**    |   **Last Mile**    |       **46**       |     **RTO IN TRANSIT**      |                       **Sometimes (Courier dependency)**                        |
|      **16**       |    **RTO DELIVERED**     |   **Last Mile**    |       **16**       |      **RTO DELIVERED**      |                       **Sometimes (Courier dependency)**                        |
|       **5**       |       **CANCELED**       |                    |       **8**        |        **CANCELLED**        |                                     **Yes**                                     |

### **Notes**

- Ensure that your system is prepared to handle incoming webhook POST requests with a content-type of `application/json`.
- The security token is optional but adds an extra layer of security by ensuring that the request is coming from Shiprocket.
- Configure your server to handle and log incoming webhook requests to ensure all tracking updates are processed.

7. # Cancel Order

This API endpoint is used to cancel one or more orders in the Shiprocket system. By providing the Shiprocket order IDs, you can request the cancellation of those specific orders.

## Endpoint : https://apiv2.shiprocket.in/v1/external/orders/cancel

## Method : POST

### **Sample Curl Request**

curl \--location 'https://apiv2.shiprocket.in/v1/external/orders/cancel' \\  
\--header 'Content-Type: application/json' \\  
\--header 'Authorization: Bearer {{token}}' \\  
\--data '{  
 "ids": \[16168898, 16167171\],  
 "reason": "reason to cancel the order"  
}'

### **Request Headers**

- `Content-Type` : `application/json`
- `Authorization` : `Bearer {{token}}`
  - Replace `{{token}}` with the actual bearer token received after authentication.

### **Request Parameters**

| Field     | Type     | Description                                                                    | Required |
| --------- | -------- | :----------------------------------------------------------------------------- | -------- |
| ids       | _array_  | An array of Shiprocket order IDs to be canceled. Each ID should be an integer. | Yes      |
| awb_codes | _array_  | An array of AWBs to be canceled.                                               | Yes      |
| reason    | _string_ | Reason to cancel the order                                                     | No       |

### **Example Success Response**

{"status_code":200,"message":"Order cancelled successfully."}

### **Response Parameters**

The API response will be in JSON format and may contain the following fields:

| Field       | Type     | Description                                                                                      |
| :---------- | :------- | :----------------------------------------------------------------------------------------------- |
| status_code | _int_    | Indicates whether the request was successful (200).                                              |
| message     | _string_ | A message describing the result of the request (e.g., "Orders have been successfully canceled"). |

8. Postman Collection Collection

Below is the postman curl collection link for the V2 APIs:

    [https://apidocs.shiprocket.in/\#2fe757ce-e268-4b28-8763-d6dbb8640e45](https://apidocs.shiprocket.in/#2fe757ce-e268-4b28-8763-d6dbb8640e45)

You can directly import this link on Postman.
