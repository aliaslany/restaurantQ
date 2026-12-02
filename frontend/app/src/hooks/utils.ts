
import axios from 'axios';

export async function postData(url: string = "", data: any = {}, token = ''): Promise<any> {
  // Default options are marked with *
  try {
    let headers = {
      "Content-Type": "application/json",
      "X-Parse-Application-Id": "webquality",
      "X-Parse-REST-API-Key": "alistrongmasterkeyraee",
      "X-Parse-Master-Key": "alistrongmasterkeyraee",
    }
    if (token) {
      headers['Authorization'] = token
    }
    const response = await fetch(url, {
      method: "POST", // *GET, POST, PUT, DELETE, etc.
      headers,
      body: JSON.stringify(data), // body data type must match "Content-Type" header
    });
    return await response.json(); // parses JSON response into native JavaScript objects
  } catch (error) {
    console.log(error);
    
  }

}
export async function updateDataFile(url: string = "", data: any = {}, token = ''): Promise<any> {
  // Default options are marked with *
  let headers = {
    "Content-Type": "multipart/form-data",
  }
  if (token) {
    headers['Authorization'] = token
  }
  const response = await axios.put(url, data, {headers});
  return response.data; // parses JSON response into native JavaScript objects
}
export async function postDataFile(url: string = "", data: any = {}, token = ''): Promise<any> {
  // Default options are marked with *
  let headers = {
    "Content-Type": "multipart/form-data",
  }
  if (token) {
    headers['Authorization'] = token
  }
  const response = await axios.post(url, data, {headers});
  return response.data; // parses JSON response into native JavaScript objects
}
export async function getData(url: string = "", token = ''): Promise<any> {
  // Default options are marked with *

  let headers = {

    "Content-Type": "application/json",
    "X-Parse-Application-Id": "webquality",
    "X-Parse-REST-API-Key": "alistrongmasterkeyraee",
    "X-Parse-Master-Key": "alistrongmasterkeyraee",
  }
  if (token) {
    headers['Authorization'] = token
  }
  const response = await fetch(url, {
    method: "GET", // *GET, POST, PUT, DELETE, etc.
    headers,
  });
  return await response.json(); // parses JSON response into native JavaScript objects
}
export async function deleteData(url: string = "", token = ''): Promise<any> {
  // Default options are marked with *
  let headers = {

    "Content-Type": "application/json",
    "X-Parse-Application-Id": "webquality",
    "X-Parse-REST-API-Key": "alistrongmasterkeyraee",
    "X-Parse-Master-Key": "alistrongmasterkeyraee",
  }
  if (token) {
    headers['Authorization'] = token
  }
  const response = await fetch(url, {
    method: "DELETE", // *GET, POST, PUT, DELETE, etc.
    headers,
  });
  return await response.json(); // parses JSON response into native JavaScript objects
}
export async function updateData(url: string = "", data: any = {}, token = ''): Promise<any> {
  // Default options are marked with *
  let headers = {
    "Content-Type": "application/json",
    "X-Parse-Application-Id": "webquality",
    "X-Parse-REST-API-Key": "alistrongmasterkeyraee",
    "X-Parse-Master-Key": "alistrongmasterkeyraee",
  }
  if (token) {
    headers['Authorization'] = token
  }
  const response = await fetch(url, {
    method: "PUT", // *GET, POST, PUT, DELETE, etc.
    headers,
    body: JSON.stringify(data), // body data type must match "Content-Type" header
  });
  return await response.json(); // parses JSON response into native JavaScript objects
}

export const getRandom = <T>(array: T[]): T => {
  const random_index = Math.floor(Math.random() * array.length);
  return array[random_index];
};

export const genRandomNumber = (start: number, end: number): number => {
  let number = start;
  number += Math.floor(Math.random() * (end - start));
  return number;
}

export const baseUrl = "http://localhost:5080";//95.182.101.239
