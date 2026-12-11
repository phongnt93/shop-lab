import { Injectable } from '@nestjs/common';
import { httpJson } from '@shop/common';

@Injectable()
export class ClientsService {
  get<T>(url: string): Promise<T> {
    return httpJson<T>('GET', url);
  }

  post<T>(url: string, body: unknown): Promise<T> {
    return httpJson<T>('POST', url, body);
  }
}
